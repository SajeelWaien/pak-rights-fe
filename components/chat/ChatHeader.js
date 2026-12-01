import Image from 'next/image';
import logo from '../../assets/logo.svg';
import { cn } from 'cn';

export default function ChatHeader({ hide }) {
  if (hide) {
    return null;
  }
  return (
    <header className={'flex flex-col items-center gap-2 text-center pt-12 pb-6 mx-8'}>
      <div className={"flex items-center justify-center gap-3"}>
        <span className={"flex size-16 shrink-0 items-center justify-center rounded-full bg-white p-2"}>
          <Image
            src={logo}
            alt="Pak Rights logo"
            width={48}
            height={48}
            className="size-12 object-contain"
            priority
          />
        </span>
        <h1 className={"text-3xl font-semibold tracking-tight text-primary"}>
          Pak Rights
        </h1>
      </div>
    </header>
  );
}
