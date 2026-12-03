-- Initial tables. Safe to rerun, but it will not change tables that already exist.
CREATE TABLE IF NOT EXISTS contacts (
    id      integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name    text NOT NULL CHECK (btrim(name) <> ''),
    email   text,
    company text,
    phone   text
);

CREATE TABLE IF NOT EXISTS deals (
    id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    contact_id integer NOT NULL REFERENCES contacts (id),
    title      text NOT NULL CHECK (btrim(title) <> ''),
    value      numeric(12, 2) NOT NULL DEFAULT 0 CHECK (value >= 0),
    stage      text NOT NULL DEFAULT 'Lead'
               CHECK (stage IN ('Lead', 'Negotiation', 'Won'))
);
