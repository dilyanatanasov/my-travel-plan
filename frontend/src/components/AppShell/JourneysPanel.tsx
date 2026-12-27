import FlightForm from '../FlightForm';
import ImportFlights from '../FlightForm/ImportFlights';
import FlightList from '../FlightList';

/** Add a journey, bring some in from elsewhere, and the log of them all. */
function JourneysPanel() {
  return (
    <div className="space-y-6">
      {/* "Past or future?" was a real question (friend feedback,
          2026-08-17) - answer it before the form does. */}
      <p className="text-xs text-ink-muted -mb-3">
        Your travel log - flights, trains and drives you&rsquo;ve taken. A
        future date is kept as a plan and stays out of your stats until it
        happens.
      </p>
      <FlightForm />
      <ImportFlights />
      <FlightList />
    </div>
  );
}

export default JourneysPanel;
