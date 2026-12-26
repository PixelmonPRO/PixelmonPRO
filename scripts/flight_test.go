package main

import (
	"bytes"
	"image"
	"image/draw"
	"image/gif"
	"image/png"
	"io"
	"math"
	"os"
	"slices"
	"testing"
)

func TestTrailCapacity(t *testing.T) {
	for days := 0; days <= 366; days++ {
		counts := make([]int, days)
		for i := range counts {
			counts[i] = 1 + i%30
		}
		stars := trail(counts)
		if len(stars) != days {
			t.Fatalf("%d active days", days)
		}
		seen := map[image.Point]bool{}
		for _, s := range stars {
			p := image.Pt(s.x, s.y)
			if seen[p] || p.X < 10 || p.X > 527 || p.Y < 55 || p.Y > 264 || (p.X >= 239 && p.X <= 312) {
				t.Fatalf("invalid spark %v with %d days", p, days)
			}
			seen[p] = true
		}
	}
	stars := trail([]int{1, 5, 20})
	if !(stars[0].radius < stars[1].radius && stars[1].radius < stars[2].radius && stars[2].gold) {
		t.Fatal("daily intensities")
	}
}

func TestOriginalFramesPreserved(t *testing.T) {
	src, err := os.ReadFile("../assets/intro.gif")
	if err != nil {
		t.Fatal(err)
	}
	original, err := gif.DecodeAll(bytes.NewReader(src))
	if err != nil {
		t.Fatal(err)
	}
	counts := []int{20, 1, 8, 1, 3, 2, 4, 1, 50, 23, 6, 10, 2, 1, 7, 2, 1, 1, 1, 4}
	var banner, still bytes.Buffer
	if err := render(bytes.NewReader(src), &banner, &still, counts); err != nil {
		t.Fatal(err)
	}
	result, err := gif.DecodeAll(&banner)
	if err != nil {
		t.Fatal(err)
	}
	if len(result.Image) != 72 || result.LoopCount != original.LoopCount || !slices.Equal(result.Delay, original.Delay) || !slices.Equal(result.Disposal, original.Disposal) {
		t.Fatal("animation timing or disposal changed")
	}
	bounds := original.Image[0].Bounds()
	before, after := image.NewRGBA(bounds), image.NewRGBA(bounds)
	mask := image.NewAlpha(bounds)
	stars := trail(counts)
	for _, s := range stars {
		m := int(math.Ceil(1.65 * s.radius))
		for y := -m; y <= m; y++ {
			for x := -m; x <= m; x++ {
				if float64(x*x+y*y) <= 2.72*s.radius*s.radius {
					mask.Pix[mask.PixOffset(s.x+x, s.y+y)] = 255
				}
			}
		}
	}
	poster, err := png.Decode(&still)
	if err != nil {
		t.Fatal(err)
	}
	changed := 0
	for i, frame := range result.Image {
		if frame.Bounds() != bounds {
			t.Fatal("frame was resized")
		}
		draw.Draw(before, bounds, original.Image[i], image.Point{}, draw.Over)
		draw.Draw(after, bounds, frame, image.Point{}, draw.Over)
		if i == 0 {
			check := image.NewRGBA(bounds)
			draw.Draw(check, bounds, poster, image.Point{}, draw.Src)
			if !bytes.Equal(check.Pix, after.Pix) {
				t.Fatal("still is not first frame")
			}
		}
		for j, inTrail := range mask.Pix {
			k := 4 * j
			if bytes.Equal(before.Pix[k:k+4], after.Pix[k:k+4]) {
				continue
			}
			if inTrail == 0 || j%bounds.Dx() >= 528 {
				t.Fatalf("frame %d pixel %d differs outside the trail", i, j)
			}
			changed++
		}
	}
	if changed == 0 {
		t.Fatal("no visible sparks")
	}
	t.Logf("%d frames and %d pixels checked", len(result.Image), len(result.Image)*len(mask.Pix))
}

func TestInvalidInputs(t *testing.T) {
	src, err := os.ReadFile("../assets/intro.gif")
	if err != nil {
		t.Fatal(err)
	}
	tooMany := make([]int, 367)
	for i := range tooMany {
		tooMany[i] = 1
	}
	for _, counts := range [][]int{{-1}, {0}, tooMany} {
		if err := render(bytes.NewReader(src), io.Discard, io.Discard, counts); err == nil {
			t.Fatal("invalid counts accepted")
		}
	}
	if err := render(bytes.NewReader([]byte("broken GIF")), io.Discard, io.Discard, []int{1}); err == nil {
		t.Fatal("invalid image accepted")
	}
}
