// Package rtmap supplies the R106 schedule for a test session that has
// already loaded the specified overworld map. It never opens a connection.
package rtmap

import (
	"errors"
	"fmt"
	"image/color"

	"github.com/sandertv/gophertunnel/minecraft/protocol"
	"github.com/sandertv/gophertunnel/minecraft/protocol/packet"
)

type Writer interface{ WritePacket(packet.Packet) error }

// Step runs once per game tick on the test server, on the session's write path.
// Tick zero starts a fresh run. Do not call the BP runner at the same time.
func Step(w Writer, tick int, id int64, side int32, rebind bool) error {
	switch side {
	case 1, 4, 16, 64, 128:
	default:
		return errors.New("bad patch width")
	}
	title := func(text string) error {
		return w.WritePacket(&packet.SetTitle{ActionType: packet.TitleActionSetTitle, Text: text})
	}
	key := fmt.Sprintf("M1:map/%d_0", id)
	switch tick {
	case 0:
		if err := w.WritePacket(&packet.SetTitle{ActionType: packet.TitleActionSetDurations, RemainDuration: 600}); err != nil {
			return err
		}
		return title("M1:control")
	case 40:
		return title(key)
	case 200:
		if rebind {
			return title("M1:control")
		}
	case 220:
		if rebind {
			return title(key)
		}
	case 400:
		return title("M1:off")
	case 20, 120, 300:
		c := color.RGBA{R: 32, G: 80, B: 220, A: 255}
		if tick == 120 {
			c = color.RGBA{R: 250, G: 160, B: 32, A: 255}
		} else {
			side = 128
		}
		pixels := make([]color.RGBA, side*side)
		for i := range pixels {
			pixels[i] = c
		}
		offset := protocol.Option((128 - side) / 2)
		return w.WritePacket(&packet.ClientBoundMapItemData{MapID: id, Scale: protocol.Option(byte(0)), Width: protocol.Option(side), Height: protocol.Option(side), XOffset: offset, YOffset: offset, Pixels: protocol.Option(pixels)})
	}
	return nil
}
