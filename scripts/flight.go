package main

import (
	"encoding/json"
	"fmt"
	"image"
	"image/color"
	"image/draw"
	"image/gif"
	"image/png"
	"io"
	"math"
	"os"
)

type spark struct {
	x, y          int
	radius, phase float64
	gold          bool
}

func trail(counts []int) []spark {
	points := make([]spark, len(counts))
	rows := (len(counts) + 31) / 32
	for i, n := range counts {
		column := i / rows
		cols := (len(counts) + rows - 1) / rows
		t := (float64(column) + 0.5) / float64(cols)
		if cols == 1 {
			t = .93
		}
		x := 28 + 417*t
		if x > 234 {
			x += 83
		}
		row := float64(i%rows) - float64(rows-1)/2
		y := 136 + 84*t + 30*math.Sin(2*math.Pi*t) + 8*row
		if rows == 1 {
			y += 5 * math.Sin(float64(i)*2.4)
		}
		size := 4.25
		if n >= 20 {
			size = 9.5
		} else if n >= 5 {
			size = 6.7
		}
		size *= math.Min(1, 15.5/float64(cols))
		if rows > 1 {
			size = math.Min(3.45, size*.7)
		}
		points[i] = spark{int(math.Round(x)), int(math.Round(y)), size, 2 * math.Pi * t, n >= 20}
	}
	return points
}

func illuminate(frame *image.Paletted, base *image.RGBA, s spark, phase float64) {
	pulse := math.Pow((1+math.Cos(phase-s.phase))*.5, 8)
	r := s.radius * (.76 + .38*pulse)
	m := int(math.Ceil(s.radius * 1.65))
	for j := -m; j <= m; j++ {
		for i := -m; i <= m; i++ {
			x, y := s.x+i, s.y+j
			if x < 10 || x > 527 || y < 55 || y > 264 || (x >= 239 && x <= 312) {
				continue
			}
			u, v := math.Abs(float64(i)), math.Abs(float64(j))
			d := (u*u + v*v) / (s.radius * s.radius)
			if d > 2.72 {
				continue
			}
			halo := math.Exp(-d*1.7) * (.35 + .46*pulse)
			ray := math.Max(0, 1-(u+.8*v+u*v)/r)
			core := math.Min(1, ray*1.9)
			a := math.Min(1, halo+core)
			src := base.RGBAAt(x, y)
			green := 211.0
			blue := 185.0
			if s.gold {
				green, blue = 189, 95
			}
			tint := func(v uint8, c float64) uint8 {
				return uint8(math.Round(float64(v)*(1-a) + (c+(255-c)*core)*a))
			}
			dst := color.RGBA{tint(src.R, 255), tint(src.G, green), tint(src.B, blue), 255}
			frame.SetColorIndex(x, y, uint8(frame.Palette.Index(dst)))
		}
	}
}

func render(input io.Reader, output, poster io.Writer, counts []int) error {
	if len(counts) > 366 {
		return fmt.Errorf("too many days")
	}
	for _, n := range counts {
		if n <= 0 {
			return fmt.Errorf("invalid active day")
		}
	}
	anim, err := gif.DecodeAll(input)
	if err != nil {
		return err
	}
	bounds := image.Rect(0, 0, 1280, 320)
	if anim.Config.Width != bounds.Dx() || anim.Config.Height != bounds.Dy() || len(anim.Image) != 72 || anim.LoopCount != 0 {
		return fmt.Errorf("unexpected intro format")
	}
	points := trail(counts)
	base := image.NewRGBA(bounds)
	for i, f := range anim.Image {
		if f.Bounds() != bounds || len(anim.Disposal) != len(anim.Image) || anim.Disposal[i] != gif.DisposalNone || anim.Delay[i] != 8 {
			return fmt.Errorf("unexpected frame %d", i)
		}
		draw.Draw(base, bounds, f, image.Point{}, draw.Over)
		for _, s := range points {
			illuminate(f, base, s, 2*math.Pi*float64(i)/float64(len(anim.Image)))
		}
	}
	if err := png.Encode(poster, anim.Image[0]); err != nil {
		return err
	}
	return gif.EncodeAll(output, anim)
}

func run() error {
	if len(os.Args) != 3 {
		return fmt.Errorf("expected source GIF and temporary poster paths")
	}
	var counts []int
	if err := json.NewDecoder(os.Stdin).Decode(&counts); err != nil {
		return err
	}
	f, err := os.Open(os.Args[1])
	if err != nil {
		return err
	}
	defer f.Close()
	poster, err := os.OpenFile(os.Args[2], os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if err != nil {
		return err
	}
	err = render(f, os.Stdout, poster, counts)
	if closeErr := poster.Close(); err == nil {
		return closeErr
	}
	return err
}

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
