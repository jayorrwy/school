export default function MathsMillionaire() {
  return (
    <div className="fixed inset-0 bg-[#07081a]" data-testid="maths-millionaire-frame">
      <iframe
        src="/maths-millionaire.html"
        className="w-full h-full border-none"
        title="Maths Millionaire — P4 Term 3"
        allow="autoplay"
      />
    </div>
  );
}
