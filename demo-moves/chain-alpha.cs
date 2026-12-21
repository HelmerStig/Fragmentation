using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class ChainAlpha {
    // Coordinates and background palette belong to Slave's original Idle atlas.
    public static int Clean(Bitmap sheet, int x, int y) {
        int removed = 0;
        var cell = new Rectangle(x, y, 768, 768);
        var data = sheet.LockBits(cell, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        try {
            var pixels = new int[768 * 768];
            for (int j = 150; j < 540; j++)
                Marshal.Copy(IntPtr.Add(data.Scan0, j * data.Stride), pixels, j * 768, 768);
            for (int j = 155; j < 535; j++) {
                for (int i = 110; i < 710; i++) {
                    if (!(i >= 535 || (i < 330 && j >= 400) || (i >= 274 && i < 330 && j >= 340))) continue;
                    int k = j * 768 + i;
                    if ((pixels[k] & 0xffffff) != 0xf6ecea) continue;
                    // Isolated highlights stay intact. Clear the background core
                    // and its one-pixel pale fringe, leaving dark outlines alone.
                    int neighbours = 0;
                    for (int v = -1; v <= 1; v++)
                        for (int u = -1; u <= 1; u++)
                            if ((pixels[k + v * 768 + u] & 0xffffff) == 0xf6ecea) neighbours++;
                    if (neighbours < 2) continue;
                    for (int v = -1; v <= 1; v++)
                        for (int u = -1; u <= 1; u++) {
                            int rgb = pixels[k + v * 768 + u] & 0xffffff;
                            if (rgb == 0xf6ecea || rgb == 0xddcec8 || rgb == 0xc8b8b3)
                                Marshal.WriteInt32(data.Scan0, (j+v)*data.Stride + (i+u)*4, 0);
                        }
                    removed++;
                }
            }
        } finally { sheet.UnlockBits(data); }
        return removed;
    }
}
