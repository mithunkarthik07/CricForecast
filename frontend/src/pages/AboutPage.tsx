export function AboutPage() {
  return (
    <section className="page-section" aria-labelledby="about-heading">
      <h1 id="about-heading">About CricForecast</h1>

      <div className="card">
        <h2>Project Scope</h2>
        <p>
          CricForecast predicts the final Indian Premier League (IPL) first-innings total at the end
          of each completed over (overs 1 through 19) while the innings is still in progress, and
          compares the machine-learning forecast against the standard current run-rate projection.
        </p>
        <ul className="plain-list">
          <li>Standard 20-over regulation first innings only (super overs &amp; rain-reduced starts excluded).</li>
          <li>Manual 14-field match state entry with explicit unknown-batter support.</li>
          <li>Second-innings chase prediction, win probability, and live feeds are out of scope.</li>
        </ul>
      </div>

      <div className="card">
        <h2>Data Attribution &amp; Licence</h2>
        <p>
          All IPL ball-by-ball match records originate from{" "}
          <a href="https://cricsheet.org/downloads/" target="_blank" rel="noreferrer">
            Cricsheet
          </a>{" "}
          and are used under the{" "}
          <a
            href="https://opendatacommons.org/licenses/by/1-0/"
            target="_blank"
            rel="noreferrer"
          >
            Open Data Commons Attribution License 1.0 (ODC-By)
          </a>
          . Original CricForecast source code is licensed under the MIT License.
        </p>
        <p>
          Source repository:{" "}
          <a
            href="https://github.com/mithunkarthik07/CricForecast"
            target="_blank"
            rel="noreferrer"
          >
            github.com/mithunkarthik07/CricForecast
          </a>
        </p>
      </div>
    </section>
  );
}
