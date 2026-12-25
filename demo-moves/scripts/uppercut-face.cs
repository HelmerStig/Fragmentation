using System;
using System.Drawing;

public static class UppercutFace {
    // Upper lip positions in the original 768px cells, starting at source frame 4.
    static readonly int[,] keys = {
        {437,264}, {438,273}, {439,279}, {439,281}, {440,284},
        {441,285}, {444,286}, {452,287}, {495,244}, {512,222}
    };
    static readonly double[] open = {.24,.30,.39,.5,.62,.75,.88,1,1,.96};

    public static void Apply(Bitmap sheet, Bitmap face, int x, int y, int source) {
        int i=source-4;
        if(i<0 || i>=open.Length) return;
        double weight=Math.Min(1,(i+1)*.34)*(source==13?.78:1);
        for(int dy=-34;dy<=19;dy++) for(int dx=-20;dx<=10;dx++){
            // Separate feathered masks keep the nose, beard contour and scarf intact.
            bool brow=dy < -10;
            // The profile turns upward in the motion-blurred contact frame.
            double v=brow?dy+(source==13?10:0):dy/open[i];
            double u=brow?(dx+3)/16.0:dx/10.8;
            double h=brow?(v+21)/11:(v-6)/13;
            double mix=Math.Min(1,(1-u*u-h*h)*3)*weight;
            if(mix<=0)continue;
            int px=x+keys[i,0]+dx,py=y+keys[i,1]+dy;
            Color a=sheet.GetPixel(px,py);
            if(a.A<250)continue;
            Color b=face.GetPixel(71+dx,70+(int)Math.Round(v));
            sheet.SetPixel(px,py,Color.FromArgb(a.A,
                (int)(a.R+(b.R-a.R)*mix),(int)(a.G+(b.G-a.G)*mix),(int)(a.B+(b.B-a.B)*mix)));
        }
    }
}
