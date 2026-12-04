'use strict';

const mongoose = require('mongoose');

/**
 * Single-use, admin-issued link emailed to an event's organizer.
 *
 *   purpose 'event_password'    -> organizer sets a new event (join) password
 *   purpose 'account_recovery'  -> organizer sets a new account password (after an admin reset)
 *
 * Only the SHA-256 of the token is stored, so a database read can't be turned into a
 * working link. The plaintext token exists only in the emailed URL.
 */
const schema = new mongoose.Schema({
  eventId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  username:   { type: String, required: true, trim: true },          // organizer account the link acts on
  purpose:    { type: String, enum: ['event_password', 'account_recovery'], required: true },
  tokenHash:  { type: String, required: true, unique: true },
  expiresAt:  { type: Date, required: true },
  usedAt:     { type: Date, default: null },
  revokedAt:  { type: Date, default: null },
  issuedBy:   { type: String, default: '' },                         // admin label, for the audit trail
  sentTo:     { type: String, default: '' },                         // masked address, never the full one
}, { timestamps: true });

// Clean up an hour after expiry.
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 });

module.exports = mongoose.model('OrganizerMagicLink', schema);
