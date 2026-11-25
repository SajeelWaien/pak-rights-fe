export default function QuestionBubble({ question }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[85%] rounded-2xl bg-primary px-4 py-3 text-primary-foreground">
        {question}
      </p>
    </div>
  );
}
