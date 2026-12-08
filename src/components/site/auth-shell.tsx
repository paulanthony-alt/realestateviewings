import Image from "next/image";
import type { ReactNode } from "react";
import mesaTwilight from "@/assets/stills/mesa-twilight.jpg";

/** Split composition: a quiet form column beside a full-height still. */
export function AuthShell({ title, intro, children }: { title: ReactNode; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-[100svh] lg:grid-cols-2">
      <div className="frame flex flex-col justify-center pb-20 pt-32 lg:max-w-none lg:px-[clamp(2rem,6vw,7rem)]">
        <div className="w-full max-w-md">
          <h1 className="rise font-serif text-headline">{title}</h1>
          {intro ? <div className="mt-5 leading-relaxed text-ash">{intro}</div> : null}
          <div className="mt-10">{children}</div>
        </div>
      </div>
      <div className="relative hidden bg-night lg:block" aria-hidden="true">
        <Image src={mesaTwilight} alt="" fill sizes="50vw" className="object-cover object-[70%_50%]" />
        <p className="label absolute bottom-6 left-6 bg-night/70 px-2 py-1 text-mist/85">
          Demonstration still · studio-rendered fictional residence
        </p>
      </div>
    </div>
  );
}
