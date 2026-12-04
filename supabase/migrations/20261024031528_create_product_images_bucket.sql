/*
# Create product-images storage bucket

1. Purpose
- Create a public storage bucket named `product-images` for storing product photos uploaded by store owners (renters).
- This bucket is public so that product images can be displayed on the marketplace feed and storefront pages.
2. Storage
- Bucket `product-images` is created as a public bucket (anyone can read images).
- Policies allow anon + authenticated to upload, read, update, and delete objects in this bucket.
3. Security
- Public read access is intentional: product images are displayed on the public marketplace.
- Write access is open to anon + authenticated since the app uses app-level auth (no Supabase Auth sessions).
- This is acceptable for a marketplace where store owners upload product images from the frontend.
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read product images" ON storage.objects;
CREATE POLICY "Public read product images"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Anyone can upload product images" ON storage.objects;
CREATE POLICY "Anyone can upload product images"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Anyone can update product images" ON storage.objects;
CREATE POLICY "Anyone can update product images"
ON storage.objects FOR UPDATE
TO anon, authenticated
USING (bucket_id = 'product-images')
WITH CHECK (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Anyone can delete product images" ON storage.objects;
CREATE POLICY "Anyone can delete product images"
ON storage.objects FOR DELETE
TO anon, authenticated
USING (bucket_id = 'product-images');