import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.channels.FileChannel;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.Map;
import org.iq80.leveldb.impl.LogMonitor;
import org.iq80.leveldb.impl.LogReader;
import org.iq80.leveldb.util.Slice;

class ReadSubchunks {
    record Entry(long sequence, byte[] key, byte[] value) {}

    static int length(ByteBuffer batch) {
        int value = 0;
        for (int shift = 0; shift < 32; shift += 7) {
            int b = Byte.toUnsignedInt(batch.get());
            value |= (b & 127) << shift;
            if (b < 128) {
                if (value < 0 || value > batch.remaining()) throw new IllegalArgumentException("Invalid field length");
                return value;
            }
        }
        throw new IllegalArgumentException("Invalid field length varint");
    }

    static byte[] bytes(ByteBuffer batch) {
        byte[] result = new byte[length(batch)];
        batch.get(result);
        return result;
    }

    static boolean matches(byte[] key) {
        if (key.length != 10 || key[8] != 0x2f || (key[9] != 12 && key[9] != 13)) return false;
        for (int i = 0; i < 8; i++) if (key[i] != 0) return false;
        return true;
    }

    static void read(Path file, Map<Byte, Entry> entries) throws IOException {
        try (FileChannel channel = FileChannel.open(file, StandardOpenOption.READ)) {
            LogMonitor monitor = new LogMonitor() {
                public void corruption(long bytes, String reason) { throw new IllegalArgumentException(reason); }
                public void corruption(long bytes, Throwable cause) { throw new IllegalArgumentException(cause); }
            };
            LogReader reader = new LogReader(channel, monitor, true, 0);
            Slice record;
            while ((record = reader.readRecord()) != null) {
                ByteBuffer batch = record.toByteBuffer().order(ByteOrder.LITTLE_ENDIAN);
                long sequence = batch.getLong();
                int count = batch.getInt();
                if (count < 0 || count > batch.remaining()) throw new IllegalArgumentException("Invalid batch count");
                for (int index = 0; index < count; index++) {
                    int type = Byte.toUnsignedInt(batch.get());
                    if (type > 1) throw new IllegalArgumentException("Unsupported write batch record");
                    byte[] key = bytes(batch);
                    byte[] value = type == 1 ? bytes(batch) : new byte[0];
                    if (!matches(key)) continue;
                    Entry old = entries.get(key[9]);
                    if (old == null || old.sequence() < sequence + index) {
                        entries.put(key[9], new Entry(sequence + index, key, value));
                    }
                }
                if (batch.hasRemaining()) throw new IllegalArgumentException("Unexpected trailing write-batch data");
            }
        }
    }

    public static void main(String[] args) throws IOException {
        Map<Byte, Entry> entries = new HashMap<>();
        try (var files = Files.list(Path.of(args[0]))) {
            for (var file : files.filter(path -> path.getFileName().toString().endsWith(".log")).sorted().toList()) {
                read(file, entries);
            }
        }
        for (byte section : new byte[]{12, 13}) {
            Entry entry = entries.get(section);
            if (entry == null || entry.value().length < 3) throw new IllegalStateException("Missing value for section " + section);
            System.out.println(section + " " + HexFormat.of().formatHex(entry.key()) + " " +
                HexFormat.of().formatHex(Arrays.copyOf(entry.value(), 3)) + " " + entry.value().length);
        }
    }
}
