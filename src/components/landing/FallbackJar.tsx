import Image from "next/image";

export default function FallbackJar() {
  return (
    <div className="jar-fallback" aria-hidden="true">
      <Image
        className="jar-fallback-image"
        src="/images/pas-jar-poster-render.webp"
        alt=""
        width={853}
        height={941}
        loading="lazy"
      />
    </div>
  );
}
