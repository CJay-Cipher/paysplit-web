/** The dark, softly lit background shared by the landing hero and the sign-in screens. Sits behind its parent's content. */
export function DarkStage() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-[#06080c]">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#000_0%,#0b1118_100%)]" />
      <div className="ambient absolute -bottom-40 -right-32 size-[42rem] animate-[drift_14s_ease-in-out_infinite] rounded-full bg-[#33A7F5]/25 blur-[120px]" />
      <div className="ambient absolute -left-40 -top-40 size-[30rem] animate-[drift_18s_ease-in-out_infinite_reverse] rounded-full bg-[#8B3DF5]/20 blur-[120px]" />
      <div className="absolute inset-0 opacity-60 [background-image:linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_40%,black,transparent_80%)]" />
    </div>
  )
}
