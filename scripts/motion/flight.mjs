import { Path2D } from "@napi-rs/canvas"

const tau = 2 * Math.PI
const { sin, cos } = Math

export function pose(t) {
  const orbit = tau * t
  const beat = orbit * 3 + 0.74 * sin(orbit * 2) - 0.16 * sin(orbit)
  const effort = 0.86 + 0.16 * cos(orbit + 0.6)
  const lift = 0.5 * (1 - cos(beat))
  return {
    orbit, beat, effort, lift,
    x: 9 * sin(orbit) + 1.8 * sin(beat - 0.3),
    y: 5.6 * sin(orbit - 1.1) + 6.1 * cos(beat - 0.24),
    pitch: 0.042 * sin(beat - 0.9) - 0.024 * sin(orbit),
    roll: 0.06 * sin(orbit + 0.4),
  }
}

function gradient(ctx, x, y, u, v, colors) {
  const g = ctx.createLinearGradient(x, y, u, v)
  colors.forEach((color, index) => g.addColorStop(index / (colors.length - 1), color))
  return g
}

function fill(ctx, path, color) {
  ctx.fillStyle = color
  ctx.fill(new Path2D(path))
}

function tail(ctx, motion, c) {
  const { orbit, beat } = motion
  const knots = [
    [733,143,2], [706,154,6], [680,149,14], [654,137,20],
    [635,154,18], [644,172,7], [656,193,16], [645,216,12],
    [619,231,12], [593,234,16], [560,223,15], [542,226,9], [529,240,0.2],
  ].map(([x,y,width], i) => {
    const q = i / 12
    const wave = orbit * 2 - 8 * q
    return [
      x + q * (8 * sin(wave - 0.4) - 11 * cos(orbit - 1.5 * q)),
      y + q * (13 * sin(wave + 1.2) + 7 * sin(beat - 8.5 * q) - 5) + 14 * motion.lift * sin(Math.PI * q),
      width * (1 - 0.25 * sin(wave) * sin(wave)),
    ]
  })
  const strip = []
  for (let i = 0; i < knots.length - 1; i++) {
    for (let j = 0; j < 9; j++) {
      const u = j / 9
      strip.push(knots[i].map((b, axis) => {
        const a = knots[Math.max(i - 1, 0)][axis]
        const d = knots[Math.min(i + 2, knots.length - 1)][axis]
        const end = knots[i + 1][axis]
        return b + 0.5*u*((end-a)+u*((2*a-5*b+4*end-d)+u*(3*(b-end)+d-a)))
      }))
    }
  }
  strip.push(knots.at(-1))
  const sides = strip.map(([x,y,w], i) => {
    const a = strip[Math.max(0,i-1)]
    const b = strip[Math.min(strip.length-1,i+1)]
    const dx = b[0]-a[0], dy = b[1]-a[1]
    const half = w / (2 * Math.hypot(dx,dy))
    return s => [x + s * dy * half, y - s * dx * half]
  })
  const ribbon = (first, last, lower, upper, paint) => {
    ctx.fillStyle = paint
    ctx.beginPath()
    for (let i=first; i<=last; i++) ctx.lineTo(...sides[i](lower))
    for (let i=last; i>=first; i--) ctx.lineTo(...sides[i](upper))
    ctx.closePath()
    ctx.fill()
  }
  const last = sides.length-1
  const fog = ctx.createLinearGradient(520,0,700,0)
  fog.addColorStop(0,c.lilac+"00")
  fog.addColorStop(.34,c.lilac+"66")
  fog.addColorStop(.73,c.violet)
  fog.addColorStop(1,c.body)
  ribbon(0,last,-1,1,fog)
  ribbon(0,42,-1,.24,gradient(ctx,638,151,716,149,[c.violet,c.lilac,c.body]))
  ribbon(25,47,.28,1,c.deep+"6b")
  ribbon(47,72,-1,-.20,gradient(ctx,655,182,628,227,[c.navy+"60",c.deep+"18"]))
  ribbon(7,38,-1,-.89,c.rim+"8c")
  ribbon(47,86,.87,1,gradient(ctx,657,190,603,242,[c.ice+"98",c.ice+"00"]))
}

function project(motion, far) {
  const side = far ? 1 : -1
  const origin = far ? 749 : 741
  const span = far ? 133 : 122
  const { beat, effort, roll } = motion
  return (x, y) => {
    const s = Math.max(0, Math.min(1.06, side * (x - origin) / span))
    const primary = Math.max(0,(s-.23)/.77)
    const timing = beat + .16 - .23*s - .22*primary*primary + (far ? .055 : 0)
    const drive = .5 * (1 - cos(timing)) * effort
    const tuck = Math.max(0, -sin(timing))
    const theta = side * drive * (far ? 1.00 : 1.18) + roll
    const bend = 4*s*(1-s) * (11*drive + 16*tuck - 5*sin(timing))
    const dx = (x-origin) * (1 - .19*tuck*tuck - (far ? .14 : .02)*drive)
    const dy = (y-134) * (1 - .15*tuck)
    return [origin + dx*cos(theta) - dy*sin(theta),
      134 + dx*sin(theta) + dy*cos(theta) - bend - 7*primary*sin(timing)]
  }
}

function wing(ctx, motion, c, far) {
  const xy = project(motion, far)
  const path = (d, paint) => {
    const mapped = d.replace(/(\d+(?:\.\d+)?) (\d+(?:\.\d+)?)/g, (_, x, y) => xy(+x,+y).join(" "))
    fill(ctx,mapped,paint)
  }
  if (far) {
    const back = gradient(ctx,...xy(811,113),...xy(811,142),[c.navy,c.deep,c.steel,c.ice])
    path("M738 140Q760 108 772 111C809 123 853 121 883 101Q866 124 846 125L851 123Q835 132 807 130L809 129Q785 132 773 129L751 146Z",back)
    path("M753 133Q763 115 774 114C819 125 853 119 883 101Q849 131 780 124Q771 124 753 133",c.violet+"ab")
    path("M773 128Q822 132 851 121Q829 132 795 131L800 129Q789 132 773 128",c.ice+"6e")
    path("M744 138L761 121Q771 115 783 117L810 120Q786 117 771 110Q761 111 744 138",c.deep)
    path("M835 118Q866 113 882 101Q869 113 835 118",c.rim)
    return
  }
  const upper = gradient(ctx,...xy(695,94),...xy(692,135),[c.deep,c.violet,c.body,c.ice])
  const under = gradient(ctx,...xy(679,98),...xy(672,123),[c.steel,c.ice,c.rim])
  path("M759 139Q743 115 726 103C690 101 644 79 619 51Q620 73 633 88L649 103Q685 114 704 134L733 150Q753 149 759 139",upper)
  path("M735 147Q704 141 687 130Q668 121 661 114Q645 107 636 94Q654 97 687 105Q724 119 735 147",c.steel)
  const feathers = [
    [738,139,726,145,715,140], [735,135,718,143,706,136],
    [730,130,715,140,695,133], [723,126,711,138,680,130],
    [716,120,702,133,668,119], [706,114,682,124,654,112],
    [690,107,666,114,641,101], [667,98,644,107,633,90],
  ]
  for (const [x,y,ex,ey,tx,ty] of feathers) {
    path("M"+x+" "+y+"Q"+ex+" "+(ey+3)+" "+tx+" "+ty+"Q"+(tx+9)+" "+(ty-3)+" "+(x-2)+" "+(y-7)+"Z",under)
    path("M"+x+" "+y+"Q"+ex+" "+(ey+4)+" "+tx+" "+ty+"Q"+ex+" "+(ey+1.8)+" "+x+" "+y,c.navy+"58")
  }
  path("M743 140Q729 109 708 107C671 100 638 82 620 57Q622 77 638 95Q685 102 714 121Q730 132 735 148Z",upper)
  path("M750 134L725 104Q665 98 619 51Q628 75 671 93L667 91Q714 108 735 118Z",c.deep+"ac")
  path("M619 51Q647 82 697 96L725 103Q739 115 750 133Q734 113 724 105C689 101 639 80 619 51",c.rim+"a6")
  path("M631 80Q669 97 692 106L671 102Q696 111 707 118Q678 107 652 101L656 100Q635 96 631 80",c.ice+"51")
  path("M644 94L685 106L664 103Z",c.rim+"65")
}

export function drawBird(ctx, t, c) {
  const m = pose(t)
  ctx.save()
  ctx.translate(742+m.x,144+m.y)
  ctx.rotate(m.pitch)
  ctx.translate(-742,-144)
  tail(ctx,m,c)
  wing(ctx,m,c,true)
  fill(ctx,"M744 155L726 191Q721 201 717 194L720 192L733 162Z",c.navy)
  fill(ctx,"M718 175L716 195L708 199L713 200L708 202Q717 207 721 197L725 173Z",c.deep)
  fill(ctx,"M732 171L722 191L716 194L719 197L725 194L739 166Z",c.navy)
  fill(ctx,"M717 190L719 180L724 178L720 194Z",c.steel)
  fill(ctx,"M717 184Q722 153 731 139Q742 124 756 132Q771 138 779 155L776 177Q765 153 748 164L728 177Z",
    gradient(ctx,721,133,756,173,[c.body,c.body,c.steel,c.navy]))
  fill(ctx,"M725 175Q727 162 736 150L748 143L762 150Q742 148 735 164Z",c.ice+"40")
  fill(ctx,"M737 168Q759 143 775 173Q758 157 747 165L733 174Z",c.navy+"bd")
  ctx.save()
  ctx.translate(765,149)
  ctx.rotate(.056 * sin(m.beat-.9) + .024 * cos(m.orbit))
  ctx.translate(-765,-149)
  fill(ctx,"M759 137Q771 140 776 153L786 146L790 171L795 168L779 182L770 162L754 155Z",c.body)
  fill(ctx,"M772 161L786 141L791 172L779 181Z",c.deep)
  fill(ctx,"M779 158L786 141L788 171L782 168Z",c.violet)
  fill(ctx,"M777 170L771 148L778 155Z",c.ice+"80")
  fill(ctx,"M772 162L776 155L778 174L788 172L779 182Z",c.navy)
  fill(ctx,"M779 182L795 167L788 177Z",c.steel)
  fill(ctx,"M780 174L784 172L781 175Z",c.rim)
  fill(ctx,"M778 182L782 180L778 185Z",c.navy)
  ctx.restore()
  wing(ctx,m,c,false)
  ctx.restore()
}
