using System;
using System.Drawing;

public static class SpecialFace {
    // Mouth centres in zero-based AutoSprite source poses.
    static readonly int[] spinY = {
        205,209,209,204,201,200,201,205,208,208,
        204,201,200,200,204,208,208,204,200,200,
        200,203,207,208,205,202,199,199,202,204,
        208,207,204,199,199,202,205,208,209,209
    };
    static readonly int[,] pull = {
        {22,358,249},{23,358,249},{33,362,249},{34,362,249},
        {35,362,249},{36,362,249},{37,362,249},{38,398,257},
        {39,398,257},{40,437,261},{41,437,261},{42,434,222},{43,434,222}
    };
    static readonly int[,] slam = {
        {514,348},{522,395},{521,410},{521,393},{521,393},{521,395},
        {521,387},{521,387},{522,390},{522,390},{522,390},{522,390},
        {522,390},{522,390},{522,390},{522,390}
    };
    public static void Apply(Bitmap sheet,Bitmap face,int x,int y,int frame,string move){
        int cx,cy;
        double weight,opening=1;
        bool shout=move=="GroundBreaker";
        if(shout){
            int i=frame-17;
            if(i<0||i>=slam.GetLength(0))return;
            cx=slam[i,0];cy=slam[i,1];
            weight=Math.Min(1,(16-i)*.23);
            opening=Math.Min(1,Math.Min(.55+i*.23,(17-i)*.12));
        }else if(move=="IronCyclone"){
            int i=frame-4;
            if(i<0||i>=spinY.Length)return;
            cx=427;cy=spinY[i];
            weight=Math.Min(.96,Math.Min(i+1,40-i)*.23);
        }else{
            int i=0;
            while(i<pull.GetLength(0)&&pull[i,0]!=frame)i++;
            if(i==pull.GetLength(0))return;
            cx=pull[i,1];cy=pull[i,2];
            weight=Math.Min(.9,Math.Min(i+1,13-i)*.31);
        }
        // Feather only the lips and brow. Never touch the silhouette.
        for(int dy=-34;dy<=13;dy++)for(int dx=-20;dx<=13;dx++){
            bool brow=dy< -10;
            double u=brow?(dx+(shout?-4:5))/13.0:dx/11.0;
            double v=brow?(dy+21)/10.0:dy/(shout?13*opening:7);
            double mix=weight*Math.Min(1,(1-u*u-v*v)*3);
            if(mix<=0)continue;
            int px=x+cx+dx,py=y+cy+dy;
            Color a=sheet.GetPixel(px,py);
            if(a.A<250)continue;
            Color b=face.GetPixel((shout?55:59)+dx,(shout?79:77)+(int)Math.Round(brow?dy:dy/opening));
            sheet.SetPixel(px,py,Color.FromArgb(a.A,(int)(a.R+(b.R-a.R)*mix),
                (int)(a.G+(b.G-a.G)*mix),(int)(a.B+(b.B-a.B)*mix)));
        }
    }
}
