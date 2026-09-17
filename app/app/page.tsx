import { eq } from "drizzle-orm";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";

export default async function ProjectsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const myProjects = user
    ? await db.select().from(projects).where(eq(projects.userId, user.id))
    : [];

  return (
    <div>
      <h1 className="text-2xl font-semibold">My Projects</h1>
      {myProjects.length === 0 ? (
        <p className="mt-4 text-muted-foreground">
          No projects yet. This is where your wall projects will show up.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {myProjects.map((project) => (
            <li key={project.id} className="rounded-md border p-4">
              {project.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
