package com.utkrsh.shopease.media;

import java.io.*;
import java.util.Base64;
import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;

final class CatalogJpeg {
    private CatalogJpeg() {}

    static byte[] decode(String data) {
        if (data.length() > 1000000) throw new IllegalArgumentException();
        byte[] raw = Base64.getDecoder().decode(data);
        try (var in = new MemoryCacheImageInputStream(new ByteArrayInputStream(raw))) {
            var reader = ImageIO.getImageReadersByFormatName("JPEG").next();
            try {
                reader.setInput(in, true, true);
                if (reader.getWidth(0) > 1200 || reader.getHeight(0) > 1200)
                    throw new IllegalArgumentException();
                var output = new ByteArrayOutputStream();
                if (!ImageIO.write(reader.read(0), "jpg", output))
                    throw new IllegalArgumentException();
                return output.toByteArray();
            } finally {
                reader.dispose();
            }
        } catch (IOException | RuntimeException e) {
            throw new IllegalArgumentException(e);
        }
    }
}
