import Image from "next/image";

export default function FallbackJar() {
  return (
    <div className="jar-fallback" aria-hidden="true">
      <Image
        className="jar-fallback-image"
        src="/images/pas-jar-poster.webp"
        alt=""
        width={844}
        height={1135}
        loading="lazy"
      />
    </div>
  );
}
