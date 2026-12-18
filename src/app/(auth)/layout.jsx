import Image from 'next/image';

export default function AccountLayout({ children }) {
  return (
    <div className="wrap access">
      <div className="access-image">
        <Image
          fill
          src="/images/origen-scene.webp"
          alt=""
          priority
          sizes="(max-width:760px) 100vw, 80vw"
        />
      </div>
      <div className="access-body">{children}</div>
    </div>
  );
}
