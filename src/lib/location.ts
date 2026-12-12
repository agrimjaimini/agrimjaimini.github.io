const ithaca = { label: 'Ithaca, NY', zone: 'America/New_York' };

// Switch at midnight in each destination, independent of the visitor's time zone.
const changes = [
    { at: Date.parse('2026-12-18T00:00:00-06:00'), city: { label: 'Dallas, TX', zone: 'America/Chicago' } },
    { at: Date.parse('2027-01-19T00:00:00-08:00'), city: { label: 'San Francisco, CA', zone: 'America/Los_Angeles' } },
    { at: Date.parse('2027-05-24T00:00:00-04:00'), city: { label: 'New York, NY', zone: 'America/New_York' } },
    { at: Date.parse('2027-08-23T00:00:00-04:00'), city: ithaca },
];

export function cityAt(now: number) {
    let city = ithaca;
    for (const change of changes) {
        if (change.at > now) break;
        city = change.city;
    }
    return city;
}
