import staticParams from './static-params.json';

export function companyStaticParams(): Array<{ slug: string }> {
  return staticParams.companies;
}

export function domainStaticParams(): Array<{ slug: string }> {
  return staticParams.domains;
}

export function placeStaticParams(): Array<{ place: string }> {
  const places = staticParams.places.filter((row) => Boolean(row.place?.trim()));
  return places.length ? places : [{ place: 'remote-robotics-jobs' }];
}
