package com.androidgyny.wayfinder;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.LruCache;
import java.io.ByteArrayOutputStream;
import java.io.File;

/** Small copies for portrait rows. Only called from WebView resource workers. */
final class ListCovers {
    private final LruCache<String,byte[]> cache=new LruCache<String,byte[]>(6*1024*1024){
        @Override protected int sizeOf(String key,byte[] bytes){return bytes.length;}
    };

    byte[] get(File file){
        if(!file.isFile())return null;
        String key=file.getName()+":"+file.lastModified()+":"+file.length();
        byte[] hit=cache.get(key);
        if(hit!=null)return hit;
        Bitmap image=null,scaled=null;
        try{
            BitmapFactory.Options opts=new BitmapFactory.Options();
            opts.inJustDecodeBounds=true;
            BitmapFactory.decodeFile(file.getPath(),opts);
            int edge=Math.max(opts.outWidth,opts.outHeight);
            if(edge<=192)return null;
            opts.inJustDecodeBounds=false;
            opts.inSampleSize=Integer.highestOneBit(edge/192);
            image=BitmapFactory.decodeFile(file.getPath(),opts);
            if(image==null)return null;
            float factor=192f/Math.max(image.getWidth(),image.getHeight());
            scaled=Bitmap.createScaledBitmap(image,Math.max(1,Math.round(image.getWidth()*factor)),
                Math.max(1,Math.round(image.getHeight()*factor)),true);
            ByteArrayOutputStream buffer=new ByteArrayOutputStream(12288);
            Bitmap.CompressFormat format=MainActivity.pngCover(file.getName())?Bitmap.CompressFormat.PNG:Bitmap.CompressFormat.JPEG;
            if(!scaled.compress(format,90,buffer))return null;
            byte[] bytes=buffer.toByteArray();
            cache.put(key,bytes);
            return bytes;
        }catch(RuntimeException invalid){return null;}
        finally{
            if(scaled!=null&&scaled!=image)scaled.recycle();
            if(image!=null)image.recycle();
        }
    }
}
