"""Make review sheets from the original lossless frames. Optional Pillow; no 3D edits."""
from pathlib import Path
import sys

from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent / "evidence"
dark = "#101823"
text = "#E9E4D8"
muted = "#9CADB7"


def font(size, bold=False):
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    return ImageFont.truetype(name, size)


def sheet(name, source, title, columns, rows, width, heights):
    margin, gap, heading = 32, 8, 114
    canvas = Image.new("RGB", (2*margin+len(columns)*width+(len(columns)-1)*gap,
                               heading+sum(height+46 for height in heights)+24), dark)
    draw = ImageDraw.Draw(canvas)
    draw.text((margin,18), "WOR12D    /    CENTRAL COMMAND", font=font(15,True), fill="#80C4C8")
    draw.text((margin,41), title, font=font(30,True), fill=text)
    for j,col in enumerate(columns):
        draw.text((margin+j*(width+gap),88),col,font=font(16,True),fill=muted)
    y=heading
    for (label,files),height in zip(rows,heights):
        for j,file in enumerate(files):
            with Image.open(root / source / file) as im:
                im.thumbnail((width,height),Image.Resampling.LANCZOS)
                x=margin+j*(width+gap)+(width-im.width)//2
                canvas.paste(im,(x,y+(height-im.height)//2))
        draw.text((margin,y+height+8),label,font=font(16),fill=muted)
        y+=height+46
    canvas.save(root / name,quality=92,subsampling=0,optimize=True)


if sys.argv[1:] == ["cycles"]:
    sheet("cycles-comparison.jpg","cycles","Cycles  /  matched camera and lighting",
          ["HERO.1","HERO.2"],
          [(v.title()+" oblique",[f"hero1-{v}.png",f"hero2-{v}.png"]) for v in ["front","rear"]],
          610,[523,523])
else:
    sheet("browser-comparison.jpg","browser","Command geometry and materials",
          ["HERO.1","HERO.2"],
          [(label,[f"hero1-{v}.png",f"hero2-{v}.png"]) for v,label in
           [("front","Front oblique"),("rear","Rear oblique"),("low","Low entrance view")]],
          580,[464]*3)
    sheet("mobile-comparison.jpg","browser","Mobile framing",
          ["HERO.1","HERO.2"],
          [("390 x 420  /  entrance",[f"hero{i}-mobile.png" for i in [1,2]]),
           ("390 x 844  /  full terrain",[f"hero{i}-portrait.png" for i in [1,2]])],
          390,[420,844])
