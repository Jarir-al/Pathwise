interface ExamCardProps {
  subject: string;
  date: string;
  testType: string;
}

export default function ExamCard({ subject, date, testType }: ExamCardProps) {
  return (
    <div className="bg-card text-card-foreground border border-border p-6 w-full rounded-lg">
      <h3 className="uppercase text-xs text-muted-foreground">Upcoming Exam</h3>
      <p className="text-xl mt-2 line-clamp-3" title={subject}>
        {subject}
      </p>
      <p className="text-sm mt-1">{date}</p>
      <p className="text-xs text-muted-foreground">{testType}</p>
    </div>
  );
}
