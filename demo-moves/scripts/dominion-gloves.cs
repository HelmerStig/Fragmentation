using System.Drawing;

public static class DominionGloves {
    // Match the dark leather in guard. Exclude the exposed face before masking.
    public static void Apply(Bitmap sheet, int x, int y, int frame, bool dressing) {
        if (dressing && frame == 0) return;
        int top = dressing && frame < 16 ? 253 : 42;
        for (int j=top; j<463; j++) for (int i=104; i<680; i++) {
            Color p=sheet.GetPixel(x+i,y+j);
            if (p.A==0 || p.R<97 || p.G<50 || p.G>p.R*.78 || p.B<p.G*.51 || p.B>p.G*.94) continue;
            if (dressing && frame<20 && j<236 && i>372 && i<441 && j>148) continue;
            double blend=System.Math.Min(1.0,(p.R-p.G-28)/25.0);
            if (blend<=0) continue;
            int light=(p.R+p.G)/6;
            sheet.SetPixel(x+i,y+j,Color.FromArgb(p.A,
                (int)(p.R*(1-blend)+(light+10)*blend),
                (int)(p.G*(1-blend)+light*blend),
                (int)(p.B*(1-blend)+(light+2)*blend)));
        }
    }
}
