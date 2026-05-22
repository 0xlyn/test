import { Switch, Route } from "wouter";
import { Layout } from "./components/Layout.js";
import { Dashboard } from "./pages/Dashboard.js";
import { Ambassadors } from "./pages/Ambassadors.js";
import { AmbassadorDetail } from "./pages/AmbassadorDetail.js";
import { Community } from "./pages/Community.js";
import { Admin } from "./pages/Admin.js";

export default function App() {
  return (
    <Switch>
      <Route path="/admin">
        <Admin />
      </Route>
      <Route>
        <Layout>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/ambassadors" component={Ambassadors} />
            <Route path="/ambassadors/:id" component={AmbassadorDetail} />
            <Route path="/community" component={Community} />
            <Route>
              <div className="py-24 text-center text-gray-400">
                Page not found.
              </div>
            </Route>
          </Switch>
        </Layout>
      </Route>
    </Switch>
  );
}
