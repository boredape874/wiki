package rtmap

import (
	"github.com/sandertv/gophertunnel/minecraft/protocol/packet"
	"testing"
)

type capture []packet.Packet

func (w *capture) WritePacket(p packet.Packet) error { *w = append(*w, p); return nil }
func TestSchedule(t *testing.T) {
	for _, side := range []int32{1, 4, 16, 64, 128} {
		for _, b := range []bool{false, true} {
			var c capture
			for i := 0; i <= 400; i++ {
				if err := Step(&c, i, 37, side, b); err != nil {
					t.Fatal(err)
				}
			}
			want := 7
			if b {
				want += 2
			}
			if len(c) != want {
				t.Fatal(len(c))
			}
			p := c[4].(*packet.ClientBoundMapItemData)
			v, ok := p.Pixels.Value()
			if !ok || len(v) != int(side*side) || v[0].R != 250 || p.MapID != 37 {
				t.Fatal(side)
			}
		}
	}
}
