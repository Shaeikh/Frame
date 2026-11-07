import { getCurrentUser } from "../auth";
import { HeaderBar } from "./HeaderBar";

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="site-header">
      <div className="container">
        <HeaderBar user={user} />
      </div>
    </header>
  );
}
