import Image from 'next/image';
import logo from '../../assets/logo.svg';

export default function ChatHeader() {
  return (
    <header className="flex flex-col items-center gap-2 text-center">
      <div className="flex items-center justify-center gap-3">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-white p-2">
          <Image
            src={logo}
            alt="Pak Rights logo"
            width={48}
            height={48}
            className="size-12 object-contain"
            priority
          />
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-primary">
          Pak Rights
        </h1>
      </div>
      <p className="text-muted-foreground">Ask a question about your rights.</p>
    </header>
  );
}
