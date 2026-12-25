using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class ChainAlpha {
    // Complete the short chain above the guarding hand in the airborne lash.
    // Source frame, tip x, tip y, width, arc height, vertical drift.
    static readonly int[,] airChain = {
        {14,319,-27,202,32,28},{15,302,-30,196,31,31},
        {16,284,-35,178,28,36},{17,275,-38,169,26,39},
        {18,267,-39,159,24,40},{19,263,-38,155,24,39},
        {31,404,-38,178,34,40},{32,479,-25,155,32,27},
        {33,537,-8,84,12,10}
    };
    public static void AirChain(Graphics g,int x,int y,int frame) {
        for(int i=0;i<airChain.GetLength(0);i++){
            if(airChain[i,0]!=frame)continue;
            DrawLinks(g,x+airChain[i,1],y+airChain[i,2],airChain[i,3],airChain[i,4],airChain[i,5],1.2f);
        }
    }
    static readonly int[,] lowWhip = {
        {549,45,35,0},{491,86,44,4},{470,112,36,5},{451,131,22,4},
        {443,144,14,3},{440,151,10,2},{441,156,6,2},{442,156,5,1},
        {442,153,4,0},{448,151,5,0},{449,149,7,0},{452,140,11,0},
        {455,126,14,0},{471,103,16,0},{478,72,8,-2},{493,36,-4,-1}
    };
    public static void LowWhipTip(Graphics g, int x, int y, int frame) {
        int k = frame - 19;
        if (k < 0 || k >= lowWhip.GetLength(0)) return;
        DrawLinks(g,x+764,y+lowWhip[k,0],lowWhip[k,1],lowWhip[k,3],lowWhip[k,2],1.28f);
    }
    // The aligned kick cells have 20 px of spare space after the source edge.
    public static void FinishKick(Bitmap sheet,int x,int y,string move,int frame) {
        bool low = move.StartsWith("Crouching");
        if (!low && (frame < 14 || frame > 35)) return;
        if (move == "CrouchingHeavyKick" && (frame == 30 || frame == 31 || (frame >= 41 && frame <= 47))) {
            // The trailing chain exits the left boundary during the spin.
            int edge = x + 20;
            for (int j=380; j<595; j++) {
                if (sheet.GetPixel(edge,y+j).A<100) continue;
                int start=j;
                while (j<595 && sheet.GetPixel(edge,y+j).A>=100) j++;
                double r=(j-start)*.5;
                for(int row=start;row<j;row++) {
                    double t=(row+.5-start)/r-1;
                    int cut=15-(int)(Math.Min(12,r)*Math.Sqrt(1-t*t));
                    for(int u=0;u<cut;u++)sheet.SetPixel(edge+u,y+row,Color.Transparent);
                }
            }
        }
        if (move == "StandingLightKick" && frame == 16) {
            using (var g = Graphics.FromImage(sheet)) {
                g.TranslateTransform(x+762,y+235);
                g.RotateTransform(90);
                DrawLinks(g,0,0,94,10,0,1.12f);
            }
            return;
        }
        // Round the exposed ends without moving the boot or scaling the fighter.
        int bottom=low?615:415;
        for (int j=low?180:0; j<bottom; j++) {
            if (sheet.GetPixel(x+767,y+j).A<100) continue;
            int start=j;
            while (j<bottom && sheet.GetPixel(x+767,y+j).A>=100) j++;
            double radius=(j-start)*.5;
            for(int row=start;row<j;row++) {
                double t=(row+.5-start)/radius-1;
                int reach=(int)(Math.Min(14,radius)*Math.Sqrt(1-t*t));
                for(int u=0;u<reach;u++) {
                    var p=sheet.GetPixel(x+767-u,y+row);
                    sheet.SetPixel(x+768+u,y+row,u>=reach-2?Color.FromArgb(p.A,42,30,31):p);
                }
            }
        }
    }
    // At full extension the chain crosses the source cell's right edge.
    // Height at edge, horizontal reach beyond edge, vertical drift, arc.
    static readonly int[,] whip = {
        {224,149,-28,3},{237,166,-14,2},{242,172,-3,1},{260,162,9,1},
        {270,155,25,2},{296,140,45,2},{319,120,56,0},{353,96,44,-4},
        {376,68,24,-6},{399,36,6,-5}
    };
    public static void WhipTip(Graphics g, int x, int y, int frame) {
        int k = frame - 27;
        if (k < 0 || k >= whip.GetLength(0)) return;
        DrawLinks(g,x+764,y+whip[k,0],whip[k,1],whip[k,3],whip[k,2],1.28f);
    }
    // Missing span of the raised chain at the source atlas boundary.
    // Source frame, first and last visible link centres, arch height.
    static readonly int[,] spans = {
        {15,491,611,28},{16,479,606,33},{17,470,600,37},
        {18,457,592,39},{19,447,590,40},{20,438,582,38},
        {21,431,577,34},{22,429,548,28},{23,424,535,23},
        {24,425,516,14},{25,414,503,9},{26,404,445,5}
    };
    public static void RestoreLinks(Graphics g, int x, int y, int frame) {
        if (frame < 15 || frame > 26) return;
        int row = frame - 15;
        int left = x + spans[row,1], width = spans[row,2] - spans[row,1], h = spans[row,3];
        DrawLinks(g,left,y+3,width,h,0,1f);
    }
    static void DrawLinks(Graphics g,int left,int y,int width,int h,int drift,float scale) {
        int count = Math.Max(2,(int)Math.Round(width / (15.0*scale)));
        var saved = g.Save();
        g.CompositingMode = System.Drawing.Drawing2D.CompositingMode.SourceOver;
        g.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
        using (var edge = new Pen(Color.FromArgb(38,24,28),7))
        using (var metal = new Pen(Color.FromArgb(89,73,74),3))
        using (var shine = new Pen(Color.FromArgb(173,153,148),1.5f)) {
            for (int i=0; i<=count; i++) {
                float t = (float)i / count;
                var link = g.Save();
                g.TranslateTransform(left + width*t, y + drift*t - 4*h*t*(1-t));
                g.RotateTransform((float)(Math.Atan2(drift+4*h*(2*t-1),width)*180/Math.PI));
                g.ScaleTransform(scale,scale);
                int r = i%2==0 ? 6 : 2;
                g.DrawEllipse(edge,-11,-r,22,2*r);
                g.DrawEllipse(metal,-11,-r,22,2*r);
                g.DrawArc(shine,-11,-r,22,2*r,210,65);
                g.Restore(link);
            }
        }
        g.Restore(saved);
    }
    // Each original atlas has a slightly different background palette.
    public static int Clean(Bitmap sheet, int x, int y, string move) {
        bool walking = move != "Idle";
        bool guard = move == "Block" || move == "CrouchBlock";
        bool hurt = move.StartsWith("Hurt");
        bool fullWidth = move == "SweepKnockdown" || move == "WakeUp" || move == "JumpForward" || move == "JumpBackward"
            || move == "DashForward" || move == "DashBackward"
            || move.StartsWith("Standing") || move == "ChainHook" || move == "ChainUppercut" || move == "IronCyclone" || move == "GroundBreaker"
            || move == "Dizzy" || move == "Intro" || move == "TimeOver" || move.StartsWith("Victory");
        bool dynamicPose = fullWidth || guard || hurt || move.StartsWith("Crouching") || move == "Crouch" || move == "Jump";
        int core = move == "Crouch" ? 0xf5ecec : move == "Jump" ? 0xf4ebe9 : walking ? 0xf3e8e5 : 0xf6ecea;
        if (guard) core = move == "Block" ? 0xf1eaea : 0xf3e1e0;
        if (move == "StandingLightPunch") core = 0xf3eae9;
        if (move == "ChainHook") core = 0xf2e9e7;
        if (move == "ChainUppercut") core = 0xf4eaea;
        if (move == "IronCyclone") core = 0xf3edeb;
        if (move == "GroundBreaker") core = 0xf5eeee;
        if (move == "CrouchingLightPunch") core = 0xecdcd9;
        if (move == "CrouchingLightKick") core = 0xefe0e0;
        if (move == "CrouchingMediumKick") core = 0xe9d7d5;
        if (move == "CrouchingHeavyKick") core = 0xe6d4d2;
        if (move == "CrouchingMediumPunch") core = 0xe9d7d7;
        if (move == "CrouchingHeavyPunch") core = 0xecdfdf;
        if (move == "StandingLightKick") core = 0xfcfaf2;
        if (move == "StandingMediumKick") core = 0xf3eae8;
        if (move == "StandingHeavyKick") core = 0xf3e9e7;
        if (move == "StandingMediumPunch") core = 0xf1e9ea;
        if (move == "StandingHeavyPunch") core = 0xf4edeb;
        if (move == "HurtHigh") core = 0xf2e9e9;
        if (move == "HurtMedium") core = 0xede0dc;
        if (move == "HurtLow") core = 0xf6efef;
        if (move == "HurtCrouched") core = 0xe8d8d7;
        if (move == "SweepKnockdown") core = 0xfbf7f6;
        if (move == "WakeUp") core = 0xefe4e3;
        if (move == "JumpForward") core = 0xf0e6e5;
        if (move == "JumpBackward") core = 0xf4ebe9;
        if (move == "DashForward") core = 0xf9f2f1;
        if (move == "DashBackward") core = 0xf4ebea;
        if (move == "Dizzy") core = 0xf6eeed;
        if (move == "Victory01") core = 0xf0e0da;
        if (move == "Victory02") core = 0xf6eae7;
        if (move == "Victory03") core = 0xf6eae5;
        if (move == "Intro") core = 0xf9f3f4;
        if (move == "TimeOver") core = 0xf7ebe3;
        int removed = 0;
        var cell = new Rectangle(x, y, 768, 768);
        var data = sheet.LockBits(cell, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        try {
            var pixels = new int[768 * 768];
            for (int j = 0; j < 720; j++)
                Marshal.Copy(IntPtr.Add(data.Scan0, j * data.Stride), pixels, j * 768, 768);
            for (int j = dynamicPose ? 1 : 155; j < (dynamicPose ? 719 : walking ? 555 : 535); j++) {
                for (int i = dynamicPose ? 1 : walking ? 65 : 110; i < (dynamicPose ? 767 : 710); i++) {
                    if (dynamicPose ? (!fullWidth && i >= 310 && i < 508 && !(guard && (j > 540 || i > 415))) : walking ? !(i >= 535 || (i < 320 && j >= 330)) :
                        !(i >= 535 || (i < 330 && j >= 400) || (i >= 274 && i < 330 && j >= 340))) continue;
                    int k = j * 768 + i;
                    if ((pixels[k] & 0xffffff) != core) continue;
                    // Isolated highlights stay intact. Clear the background core
                    // and its one-pixel pale fringe, leaving dark outlines alone.
                    int neighbours = 0;
                    for (int v = -1; v <= 1; v++)
                        for (int u = -1; u <= 1; u++)
                            if ((pixels[k + v * 768 + u] & 0xffffff) == core) neighbours++;
                    if (neighbours < 2) continue;
                    for (int v = -1; v <= 1; v++)
                        for (int u = -1; u <= 1; u++) {
                            int rgb = pixels[k + v * 768 + u] & 0xffffff;
                            if (rgb == core || rgb == 0xddcec8 || rgb == 0xc8b8b3 ||
                                (walking && (rgb & 255) >= 175 && Math.Abs((rgb >> 16) - (rgb & 255)) < 28))
                                Marshal.WriteInt32(data.Scan0, (j+v)*data.Stride + (i+u)*4, 0);
                        }
                    removed++;
                }
            }
        } finally { sheet.UnlockBits(data); }
        return removed;
    }
}
