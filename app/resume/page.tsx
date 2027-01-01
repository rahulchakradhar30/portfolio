import type { Metadata } from "next";
import serverFirebaseHelpers from "@/app/lib/firebaseServer";
import type {
  Certification,
  ExperienceItem,
  PortfolioContent,
  Project,
  Skill,
} from "@/app/lib/types";
import ResumeClient from "./ResumeClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Resume | Rahul Chakradhar",
  description:
    "Live, printable resume of Rahul Chakradhar Perepogu — AI/ML Engineer and Full Stack Developer.",
};

export default async function ResumePage() {
  const [content, experiences, projects, skills, certifications] =
    await Promise.all([
      serverFirebaseHelpers.getPortfolioContent().catch(() => null),
      serverFirebaseHelpers.getVisibleExperiences().catch(() => []),
      serverFirebaseHelpers.getAllProjects().catch(() => []),
      serverFirebaseHelpers.getAllSkills().catch(() => []),
      serverFirebaseHelpers.getAllCertifications().catch(() => []),
    ]);

  return (
    <ResumeClient
      content={content as PortfolioContent | null}
      experiences={experiences as ExperienceItem[]}
      projects={projects as Project[]}
      skills={skills as Skill[]}
      certifications={certifications as Certification[]}
    />
  );
}
