export default function Loading() {
  return (
    <div className="container-page pt-40 pb-24" aria-busy="true" aria-label="Loading project">
      <div className="skeleton mb-6 h-4 w-32 rounded-full" />
      <div className="skeleton mb-4 h-16 w-3/4 rounded-2xl" />
      <div className="skeleton mb-12 h-6 w-1/2 rounded-full" />
      <div className="skeleton aspect-[21/9] w-full rounded-[2rem]" />
    </div>
  );
}
