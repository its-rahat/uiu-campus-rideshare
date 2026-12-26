exports.up = async function up(knex) {
  await knex.raw('CREATE EXTENSION IF NOT EXISTS postgis');

  await knex.schema.createTable('users', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('full_name', 120).notNullable();
    table.string('email', 320).notNullable().unique();
    table.string('phone', 32).unique();
    table.string('gender', 24).notNullable();
    table.timestamp('email_verified_at', { useTz: true });
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
  await knex.raw("ALTER TABLE users ADD CONSTRAINT users_gender_check CHECK (gender IN ('woman', 'man', 'non_binary', 'prefer_not_to_say'))");
  await knex.raw('ALTER TABLE users ADD CONSTRAINT users_email_lowercase_check CHECK (email = lower(email))');

  await knex.schema.createTable('email_otps', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.string('email', 320).notNullable();
    table.string('code_hash', 255).notNullable();
    table.string('purpose', 24).notNullable();
    table.integer('attempts').notNullable().defaultTo(0);
    table.timestamp('expires_at', { useTz: true }).notNullable();
    table.timestamp('consumed_at', { useTz: true });
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
  await knex.raw("ALTER TABLE email_otps ADD CONSTRAINT email_otps_purpose_check CHECK (purpose IN ('signup', 'login', 'email_change'))");
  await knex.raw('ALTER TABLE email_otps ADD CONSTRAINT email_otps_attempts_check CHECK (attempts BETWEEN 0 AND 10)');

  await knex.schema.createTable('verifications', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().unique().references('id').inTable('users').onDelete('CASCADE');
    table.uuid('reviewed_by').references('id').inTable('users').onDelete('SET NULL');
    table.string('status', 16).notNullable().defaultTo('pending');
    table.string('document_path', 500);
    table.text('review_note');
    table.timestamp('submitted_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('reviewed_at', { useTz: true });
  });
  await knex.raw("ALTER TABLE verifications ADD CONSTRAINT verifications_status_check CHECK (status IN ('pending', 'approved', 'rejected'))");

  await knex.schema.createTable('vehicles', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('owner_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('make', 80).notNullable();
    table.string('model', 80).notNullable();
    table.string('color', 40).notNullable();
    table.string('license_plate', 24).notNullable().unique();
    table.integer('seat_capacity').notNullable();
    table.boolean('is_active').notNullable().defaultTo(true);
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
  await knex.raw('ALTER TABLE vehicles ADD CONSTRAINT vehicles_seat_capacity_check CHECK (seat_capacity BETWEEN 1 AND 8)');

  await knex.schema.createTable('rides', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('driver_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
    table.uuid('vehicle_id').notNullable().references('id').inTable('vehicles').onDelete('RESTRICT');
    table.string('ride_type', 20).notNullable();
    table.boolean('women_only').notNullable().defaultTo(false);
    table.specificType('origin', 'geometry(Point, 4326)').notNullable();
    table.specificType('destination', 'geometry(Point, 4326)').notNullable();
    table.specificType('route', 'geometry(LineString, 4326)');
    table.integer('seats_offered').notNullable();
    table.integer('seats_available').notNullable();
    table.decimal('total_fare', 10, 2).notNullable();
    table.string('status', 16).notNullable().defaultTo('open');
    table.timestamp('departure_at', { useTz: true }).notNullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
  await knex.raw("ALTER TABLE rides ADD CONSTRAINT rides_type_check CHECK (ride_type IN ('shared_trip', 'own_vehicle'))");
  await knex.raw("ALTER TABLE rides ADD CONSTRAINT rides_status_check CHECK (status IN ('open', 'full', 'in_progress', 'completed', 'cancelled'))");
  await knex.raw('ALTER TABLE rides ADD CONSTRAINT rides_seats_check CHECK (seats_offered > 0 AND seats_available BETWEEN 0 AND seats_offered)');
  await knex.raw('ALTER TABLE rides ADD CONSTRAINT rides_fare_check CHECK (total_fare >= 0)');
  await knex.raw('CREATE INDEX rides_origin_gix ON rides USING GIST (origin)');
  await knex.raw('CREATE INDEX rides_destination_gix ON rides USING GIST (destination)');
  await knex.raw('CREATE INDEX rides_route_gix ON rides USING GIST (route)');
  await knex.raw('CREATE INDEX rides_departure_idx ON rides (departure_at)');

  await knex.schema.createTable('seat_requests', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('ride_id').notNullable().references('id').inTable('rides').onDelete('CASCADE');
    table.uuid('rider_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
    table.integer('seats_requested').notNullable().defaultTo(1);
    table.string('status', 16).notNullable().defaultTo('pending');
    table.text('note');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['ride_id', 'rider_id']);
  });
  await knex.raw('ALTER TABLE seat_requests ADD CONSTRAINT seat_requests_seats_check CHECK (seats_requested BETWEEN 1 AND 8)');
  await knex.raw("ALTER TABLE seat_requests ADD CONSTRAINT seat_requests_status_check CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled', 'completed'))");

  await knex.schema.createTable('fare_splits', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('seat_request_id').notNullable().unique().references('id').inTable('seat_requests').onDelete('CASCADE');
    table.decimal('amount', 10, 2).notNullable();
    table.string('currency', 3).notNullable().defaultTo('BDT');
    table.string('status', 16).notNullable().defaultTo('unpaid');
    table.timestamp('paid_at', { useTz: true });
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
  await knex.raw('ALTER TABLE fare_splits ADD CONSTRAINT fare_splits_amount_check CHECK (amount >= 0)');
  await knex.raw("ALTER TABLE fare_splits ADD CONSTRAINT fare_splits_status_check CHECK (status IN ('unpaid', 'paid', 'refunded', 'waived'))");

  await knex.schema.createTable('boarding_pins', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('seat_request_id').notNullable().unique().references('id').inTable('seat_requests').onDelete('CASCADE');
    table.string('pin_hash', 255).notNullable();
    table.timestamp('expires_at', { useTz: true }).notNullable();
    table.timestamp('redeemed_at', { useTz: true });
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('sos_events', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('ride_id').notNullable().references('id').inTable('rides').onDelete('CASCADE');
    table.uuid('seat_request_id').references('id').inTable('seat_requests').onDelete('SET NULL');
    table.uuid('triggered_by').notNullable().references('id').inTable('users').onDelete('RESTRICT');
    table.specificType('location', 'geometry(Point, 4326)');
    table.text('details');
    table.string('status', 16).notNullable().defaultTo('open');
    table.timestamp('triggered_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('resolved_at', { useTz: true });
  });
  await knex.raw("ALTER TABLE sos_events ADD CONSTRAINT sos_events_status_check CHECK (status IN ('open', 'responding', 'resolved', 'false_alarm'))");
  await knex.raw('CREATE INDEX sos_events_location_gix ON sos_events USING GIST (location)');

  await knex.schema.createTable('messages', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('ride_id').notNullable().references('id').inTable('rides').onDelete('CASCADE');
    table.uuid('sender_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
    table.uuid('recipient_id').references('id').inTable('users').onDelete('SET NULL');
    table.text('body').notNullable();
    table.timestamp('read_at', { useTz: true });
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
  await knex.raw("ALTER TABLE messages ADD CONSTRAINT messages_body_check CHECK (length(trim(body)) BETWEEN 1 AND 4000)");
  await knex.raw('CREATE INDEX messages_ride_created_idx ON messages (ride_id, created_at)');

  await knex.schema.createTable('ratings', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('ride_id').notNullable().references('id').inTable('rides').onDelete('CASCADE');
    table.uuid('reviewer_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
    table.uuid('reviewee_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
    table.integer('score').notNullable();
    table.text('comment');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['ride_id', 'reviewer_id', 'reviewee_id']);
  });
  await knex.raw('ALTER TABLE ratings ADD CONSTRAINT ratings_score_check CHECK (score BETWEEN 1 AND 5)');
  await knex.raw('ALTER TABLE ratings ADD CONSTRAINT ratings_distinct_users_check CHECK (reviewer_id <> reviewee_id)');

  await knex.schema.createTable('reports', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('reporter_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
    table.uuid('reported_user_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
    table.uuid('ride_id').references('id').inTable('rides').onDelete('SET NULL');
    table.string('reason', 80).notNullable();
    table.text('details');
    table.string('status', 16).notNullable().defaultTo('open');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('resolved_at', { useTz: true });
  });
  await knex.raw("ALTER TABLE reports ADD CONSTRAINT reports_status_check CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed'))");
  await knex.raw('ALTER TABLE reports ADD CONSTRAINT reports_distinct_users_check CHECK (reporter_id <> reported_user_id)');
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('reports');
  await knex.schema.dropTableIfExists('ratings');
  await knex.schema.dropTableIfExists('messages');
  await knex.schema.dropTableIfExists('sos_events');
  await knex.schema.dropTableIfExists('boarding_pins');
  await knex.schema.dropTableIfExists('fare_splits');
  await knex.schema.dropTableIfExists('seat_requests');
  await knex.schema.dropTableIfExists('rides');
  await knex.schema.dropTableIfExists('vehicles');
  await knex.schema.dropTableIfExists('verifications');
  await knex.schema.dropTableIfExists('email_otps');
  await knex.schema.dropTableIfExists('users');
};
