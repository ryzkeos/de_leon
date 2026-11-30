export function PageLoading({ className = 'page-loading' }: { className?: string }) {
  return (
    <div className={className} role="status" aria-busy="true">
      <span className="skeleton spinner" aria-hidden="true" />
      <span>Loading...</span>
    </div>
  );
}
