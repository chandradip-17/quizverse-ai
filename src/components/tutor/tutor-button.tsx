"use client";

import { GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTutor, type TutorSubject } from "./tutor-panel";

export function TutorButton({ subject, children, ...props }: { subject: TutorSubject } & React.ComponentProps<typeof Button>) {
  const open = useTutor();
  return (
    <Button variant="outline" {...props} onClick={() => open(subject)}>
      <GraduationCap aria-hidden="true" /> {children}
    </Button>
  );
}
