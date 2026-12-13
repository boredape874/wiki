package main

import (
	"flag"
	"fmt"
	"strings"
	"time"

	"github.com/sandertv/gophertunnel/minecraft"
	"github.com/sandertv/gophertunnel/minecraft/protocol/packet"
)

// idle protocol client: connects via nethernet and stays
func main() {
	secs := flag.Int("secs", 60, "seconds to stay")
	flag.Parse()
	d := minecraft.Dialer{}
	var conn *minecraft.Conn
	var err error
	for try := 0; try < 6; try++ {
		conn, err = d.Dial("nethernet", "http://127.0.0.1:19132")
		if err == nil || !strings.Contains(err.Error(), "connection refused") {
			break
		}
		time.Sleep(3 * time.Second)
	}
	if err != nil {
		fmt.Println("DIAL ERROR:", err)
		return
	}
	defer conn.Close()
	names := map[int32]string{}
	for _, it := range conn.GameData().Items {
		names[int32(it.RuntimeID)] = it.Name
	}
	if err := conn.DoSpawn(); err != nil {
		fmt.Println("DOSPAWN ERROR:", err)
		return
	}
	fmt.Println("SPAWNED")
	deadline := time.Now().Add(time.Duration(*secs) * time.Second)
	for time.Now().Before(deadline) {
		_ = conn.SetReadDeadline(time.Now().Add(2 * time.Second))
		pk, err := conn.ReadPacket()
		if err != nil {
			if strings.Contains(err.Error(), "timeout") {
				continue
			}
			fmt.Println("READ ERR:", err)
			return
		}
		if cd, ok := pk.(*packet.CraftingData); ok {
			n := 0
			var all []interface{}
			for _, r := range cd.ShapedRecipes {
				all = append(all, r)
			}
			for _, r := range cd.ShapelessRecipes {
				all = append(all, r)
			}
			for _, r := range cd.SmithingTransformRecipes {
				all = append(all, r)
			}
			for _, r := range cd.UserDataShapelessRecipes {
				all = append(all, r)
			}
			for _, r := range cd.MultiRecipes {
				all = append(all, r)
			}
			for _, r := range cd.ShapedRecipes {
				if strings.Contains(r.RecipeID, "n05_") || strings.Contains(r.RecipeID, "n06_") {
					for _, in := range r.Input {
						fmt.Printf("RECIPEINPUT %s %#v\n", r.RecipeID, in.Descriptor)
					}
					for _, o := range r.Output {
						fmt.Printf("RECIPEOUTPUT %s item=%s count=%d meta=%d\n", r.RecipeID, names[o.ItemType.NetworkID], o.Count, o.ItemType.MetadataValue)
					}
				}
			}
			for _, r := range all {
				s := fmt.Sprintf("%T %+v", r, r)
				if strings.Contains(s, "ne:") {
					n++
					if len(s) > 500 {
						s = s[:500]
					}
					fmt.Println("RECIPE", s)
				}
			}
			fmt.Printf("CRAFTINGDATA total=%d ne_matches=%d\n", len(all), n)
		}
	}
	fmt.Println("DONE")
}
