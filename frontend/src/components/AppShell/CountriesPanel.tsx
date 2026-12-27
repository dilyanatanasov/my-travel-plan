import CountryList from '../CountryList';
import CountrySelector from '../CountrySelector';
import type { VisitActions } from '../../features/visits/useVisitActions';
import type { Country, Visit } from '../../types';

interface CountriesPanelProps {
  countries: Country[];
  visits: Visit[];
  isLoading: boolean;
  onAddCountry: (country: Country) => void;
  changeCountry: VisitActions['changeCountry'];
  removeVisitWithUndo: VisitActions['removeVisitWithUndo'];
}

/** Search to add a country, and the list of those already added. */
function CountriesPanel({
  countries,
  visits,
  isLoading,
  onAddCountry,
  changeCountry,
  removeVisitWithUndo,
}: CountriesPanelProps) {
  const visitedCountryIds = new Set(visits.map((visit) => visit.countryId));
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-medium text-ink mb-2">Add a country</h3>
        <CountrySelector
          countries={countries}
          visitedCountryIds={visitedCountryIds}
          onAddCountry={onAddCountry}
        />
      </div>
      <CountryList
        visits={visits}
        isLoading={isLoading}
        onRemove={removeVisitWithUndo}
        onUpdateVisitType={(visit, visitType) =>
          changeCountry(visit.country, { visitType })
        }
      />
    </div>
  );
}

export default CountriesPanel;
