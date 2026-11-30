import Image from 'next/image';
import logo from '../../assets/logo.svg';
import { cn } from 'cn';

export default function ChatHeader({ aside }) {
  return (
    <header className={cn('flex flex-col items-center gap-2 text-center py-12 mx-8', aside && 'py-6')}>
      <div className={cn("flex items-center justify-center gap-3", aside && 'self-start')}>
        <span className={cn("flex size-16 shrink-0 items-center justify-center rounded-full bg-white p-2", aside && 'size-10')}>
          <Image
            src={logo}
            alt="Pak Rights logo"
            width={48}
            height={48}
            className="size-12 object-contain"
            priority
          />
        </span>
        <h1 className={cn("text-3xl font-semibold tracking-tight text-primary", aside && 'text-2xl')}>
          Pak Rights
        </h1>
      </div>
      {!aside && (
        <p className="text-muted-foreground">Know your rights as a citizen of Pakistan</p>
      )}
    </header>
  );
}
