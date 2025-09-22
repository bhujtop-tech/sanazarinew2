import Header from '@/components/header';

export default function Home() {
  return (
    <div>
      <Header />
      <main className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center p-24">
        <h1 className="text-4xl font-bold">Welcome to your new app!</h1>
      </main>
    </div>
  );
}
