using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class ChainAlpha {
    // Each original atlas has a slightly different background palette.
    public static int Clean(Bitmap sheet, int x, int y, bool walking) {
        int core = walking ? 0xf3e8e5 : 0xf6ecea;
        int removed = 0;
        var cell = new Rectangle(x, y, 768, 768);
        var data = sheet.LockBits(cell, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        try {
            var pixels = new int[768 * 768];
            for (int j = 150; j < 560; j++)
                Marshal.Copy(IntPtr.Add(data.Scan0, j * data.Stride), pixels, j * 768, 768);
            for (int j = 155; j < (walking ? 555 : 535); j++) {
                for (int i = walking ? 65 : 110; i < 710; i++) {
                    if (walking ? !(i >= 535 || (i < 320 && j >= 330)) :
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
