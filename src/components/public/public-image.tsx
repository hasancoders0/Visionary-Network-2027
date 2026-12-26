import Image, { type ImageProps } from "next/image";

type PublicImageProps = Omit<ImageProps, "src" | "alt"> & {
  src: string;
  alt: string;
};

export function PublicImage({ src, alt, ...props }: PublicImageProps) {
  const canOptimizeLocally = src.startsWith("/") && !src.startsWith("//");

  return <Image src={src} alt={alt} unoptimized={!canOptimizeLocally} {...props} />;
}
