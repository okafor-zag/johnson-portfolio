import { webpOf } from '../webp';

/** An image that uses the smaller WebP copy where one exists, with the
 *  original JPEG/PNG as the fallback for browsers that can't show WebP. */
export default function Pic({ src, alt, eager = false, ...rest }) {
  const webp = webpOf(src);
  const img = <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" {...rest} />;
  if (!webp) return img;
  return (
    <picture>
      <source srcSet={webp} type="image/webp" />
      {img}
    </picture>
  );
}
