const ids = {
  users: {
    driver: '10000000-0000-4000-8000-000000000001',
    rider: '10000000-0000-4000-8000-000000000002',
    other: '10000000-0000-4000-8000-000000000003',
  },
  vehicles: {
    car: '20000000-0000-4000-8000-000000000001',
    sedan: '20000000-0000-4000-8000-000000000002',
  },
  rides: {
    first: '30000000-0000-4000-8000-000000000001',
    second: '30000000-0000-4000-8000-000000000002',
  },
  request: '40000000-0000-4000-8000-000000000001',
};

exports.seed = async function seed(knex) {
  await knex.raw(`TRUNCATE TABLE
    reports, ratings, messages, sos_events, boarding_pins, fare_splits,
    seat_requests, rides, vehicles, verifications, email_otps, users
    CASCADE`);

  const now = new Date();
  const ago = (minutes) => new Date(now.getTime() - minutes * 60_000);
  const later = (minutes) => new Date(now.getTime() + minutes * 60_000);

  await knex('users').insert([
    {
      id: ids.users.driver,
      full_name: 'Ayesha Rahman (Sample)',
      email: 'ayesha.sample@example.test',
      phone: '+8801700000001',
      gender: 'woman',
      email_verified_at: ago(60),
    },
    {
      id: ids.users.rider,
      full_name: 'Tanvir Hasan (Sample)',
      email: 'tanvir.sample@example.test',
      phone: '+8801700000002',
      gender: 'man',
      email_verified_at: ago(45),
    },
    {
      id: ids.users.other,
      full_name: 'Nusrat Jahan (Sample)',
      email: 'nusrat.sample@example.test',
      phone: '+8801700000003',
      gender: 'woman',
      email_verified_at: ago(30),
    },
  ]);

  await knex('email_otps').insert({
    user_id: ids.users.rider,
    email: 'tanvir.sample@example.test',
    code_hash: 'seed-only-invalid-hash',
    purpose: 'signup',
    attempts: 1,
    expires_at: ago(120),
    consumed_at: ago(125),
  });

  await knex('verifications').insert([
    {
      user_id: ids.users.driver,
      status: 'approved',
      document_path: 'seed://sample/driver-verification',
      submitted_at: ago(1440),
      reviewed_by: ids.users.other,
      reviewed_at: ago(1380),
    },
    {
      user_id: ids.users.rider,
      status: 'pending',
      document_path: 'seed://sample/rider-verification',
    },
  ]);

  await knex('vehicles').insert([
    {
      id: ids.vehicles.car,
      owner_id: ids.users.driver,
      make: 'Toyota',
      model: 'Corolla',
      color: 'Silver',
      license_plate: 'SAMPLE-UIU-01',
      seat_capacity: 4,
    },
    {
      id: ids.vehicles.sedan,
      owner_id: ids.users.other,
      make: 'Honda',
      model: 'City',
      color: 'Blue',
      license_plate: 'SAMPLE-UIU-02',
      seat_capacity: 3,
    },
  ]);

  await knex('rides').insert([
    {
      id: ids.rides.first,
      driver_id: ids.users.driver,
      vehicle_id: ids.vehicles.car,
      ride_type: 'shared_trip',
      women_only: false,
      origin: knex.raw("ST_SetSRID(ST_MakePoint(90.4255, 23.8103), 4326)"),
      destination: knex.raw("ST_SetSRID(ST_MakePoint(90.4125, 23.7806), 4326)"),
      route: knex.raw("ST_GeomFromText('LINESTRING(90.4255 23.8103, 90.4190 23.7960, 90.4125 23.7806)', 4326)"),
      seats_offered: 3,
      seats_available: 2,
      total_fare: '360.00',
      status: 'open',
      departure_at: later(90),
    },
    {
      id: ids.rides.second,
      driver_id: ids.users.other,
      vehicle_id: ids.vehicles.sedan,
      ride_type: 'own_vehicle',
      women_only: true,
      origin: knex.raw("ST_SetSRID(ST_MakePoint(90.4255, 23.8103), 4326)"),
      destination: knex.raw("ST_SetSRID(ST_MakePoint(90.3990, 23.7510), 4326)"),
      route: knex.raw("ST_GeomFromText('LINESTRING(90.4255 23.8103, 90.4125 23.7806, 90.3990 23.7510)', 4326)"),
      seats_offered: 2,
      seats_available: 2,
      total_fare: '300.00',
      status: 'open',
      departure_at: later(180),
    },
  ]);

  await knex('seat_requests').insert({
    id: ids.request,
    ride_id: ids.rides.first,
    rider_id: ids.users.rider,
    seats_requested: 1,
    status: 'accepted',
    note: 'Sample seed request',
  });

  await knex('fare_splits').insert({
    seat_request_id: ids.request,
    amount: '120.00',
    currency: 'BDT',
    status: 'unpaid',
  });

  await knex('boarding_pins').insert({
    seat_request_id: ids.request,
    pin_hash: 'seed-only-invalid-hash',
    expires_at: later(240),
  });

  await knex('sos_events').insert({
    ride_id: ids.rides.first,
    seat_request_id: ids.request,
    triggered_by: ids.users.rider,
    location: knex.raw("ST_SetSRID(ST_MakePoint(90.4190, 23.7960), 4326)"),
    details: 'Sample resolved safety event',
    status: 'resolved',
    triggered_at: ago(2880),
    resolved_at: ago(2860),
  });

  await knex('messages').insert([
    {
      ride_id: ids.rides.first,
      sender_id: ids.users.rider,
      recipient_id: ids.users.driver,
      body: 'Sample message: I will be near the main gate.',
      created_at: ago(10),
    },
    {
      ride_id: ids.rides.first,
      sender_id: ids.users.driver,
      recipient_id: ids.users.rider,
      body: 'Sample message: Thanks, see you there.',
      read_at: ago(5),
    },
  ]);

  await knex('ratings').insert({
    ride_id: ids.rides.first,
    reviewer_id: ids.users.rider,
    reviewee_id: ids.users.driver,
    score: 5,
    comment: 'Sample rating',
  });

  await knex('reports').insert({
    reporter_id: ids.users.rider,
    reported_user_id: ids.users.other,
    ride_id: ids.rides.second,
    reason: 'sample_seed_record',
    details: 'Development seed only; not a real report.',
    status: 'dismissed',
    resolved_at: ago(60),
  });
};
