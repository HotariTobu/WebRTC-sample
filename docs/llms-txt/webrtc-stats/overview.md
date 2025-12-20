# Overview

The WebRTC Statistics API specification defines how applications can access statistical information about RTCPeerConnection instances through the getStats API.

## Stats Objects

Stats objects are snapshots of data copied from monitored objects at specific moments. They are returned from the getStats API as WebIDL dictionaries. Each stats object has:

- A stable identifier (id)
- A timestamp indicating when the snapshot was taken
- A type (one of the RTCStatsType enumeration values)
- Additional type-specific members

## Monitored Objects

Monitored objects are internal objects that maintain statistical data values. They typically represent WebRTC API objects like:

- RTP streams (senders/receivers)
- Media sources
- Transport connections
- ICE candidates and candidate pairs
- Data channels

When a monitored object is deleted, it ceases to appear in subsequent getStats() output.

## Stats Object References

Stats objects can reference other stats objects using stable identifiers. These references are represented as DOMString properties with names ending in "Id" or "Ids".

For example:
- An RTCInboundRtpStreamStats has a `transportId` referencing the RTCTransportStats
- An RTCTransportStats has a `selectedCandidatePairId` referencing the RTCIceCandidatePairStats

This allows applications to navigate relationships between different statistics objects.

## How getStats Works

The getStats API returns a Promise that resolves to an RTCStatsReport. This report is essentially a Map of stats objects, where:

- Keys are stats object IDs
- Values are stats dictionaries

Applications typically:
1. Call getStats() on an RTCPeerConnection or specific sender/receiver
2. Wait for the Promise to resolve
3. Iterate through the stats report
4. Compare with baseline stats to calculate interval metrics
