export default function Loading() {
  return (
    <main className="min-h-screen p-8 animate-pulse">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-28 rounded-xl bg-gray-200 dark:bg-gray-800" />
        ))}
      </div>
      <div className="h-72 rounded-xl bg-gray-200 dark:bg-gray-800 mb-4" />
      <div className="h-64 rounded-xl bg-gray-200 dark:bg-gray-800" />
    </main>
  );
}
