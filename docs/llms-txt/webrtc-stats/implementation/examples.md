# Usage Examples

Practical code examples demonstrating common patterns for using WebRTC Statistics API.

## Basic Stats Retrieval

### Get All Statistics

```javascript
async function getAllStats(pc) {
  const stats = await pc.getStats();

  console.log(`Total stats objects: ${stats.size}`);

  stats.forEach((stat, id) => {
    console.log(`${stat.type} (${id})`);
  });
}
```

### Get Specific Sender/Receiver Stats

```javascript
async function getSenderStats(sender) {
  const stats = await sender.getStats();

  let outboundStats, mediaSourceStats;

  stats.forEach(stat => {
    if (stat.type === 'outbound-rtp') {
      outboundStats = stat;
    } else if (stat.type === 'media-source') {
      mediaSourceStats = stat;
    }
  });

  return { outboundStats, mediaSourceStats };
}
```

## Packet Loss Analysis

The specification provides an example for calculating interval packet loss by comparing baseline and current stats.

### Calculate Outbound Packet Loss

```javascript
async function calculatePacketLoss(pc, baseline) {
  const now = await pc.getStats();

  let baseOutbound, currentOutbound;
  let baseRemoteInbound, currentRemoteInbound;

  // Find matching stats
  baseline.forEach(stat => {
    if (stat.type === 'outbound-rtp') baseOutbound = stat;
    if (stat.type === 'remote-inbound-rtp') baseRemoteInbound = stat;
  });

  now.forEach(stat => {
    if (stat.type === 'outbound-rtp' && stat.id === baseOutbound?.id) {
      currentOutbound = stat;
    }
    if (stat.type === 'remote-inbound-rtp' && stat.id === baseRemoteInbound?.id) {
      currentRemoteInbound = stat;
    }
  });

  if (!currentOutbound || !baseOutbound || !currentRemoteInbound || !baseRemoteInbound) {
    console.warn('Required stats not available');
    return null;
  }

  // Calculate interval metrics (from spec example)
  const packetsSent = currentOutbound.packetsSent - baseOutbound.packetsSent;
  const packetsReceived = currentRemoteInbound.packetsReceived - baseRemoteInbound.packetsReceived;

  if (packetsSent === 0) {
    return 0; // No packets sent, no loss
  }

  const intervalFractionLoss = (packetsSent - packetsReceived) / packetsSent;

  console.log(`Packets sent: ${packetsSent}`);
  console.log(`Packets received by remote: ${packetsReceived}`);
  console.log(`Loss rate: ${(intervalFractionLoss * 100).toFixed(2)}%`);

  return intervalFractionLoss;
}

// Usage
const baseline = await pc.getStats();
await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
const lossRate = await calculatePacketLoss(pc, baseline);
```

### Calculate Inbound Packet Loss

```javascript
async function calculateInboundLoss(pc, baseline) {
  const now = await pc.getStats();

  let baseInbound, currentInbound;

  baseline.forEach(stat => {
    if (stat.type === 'inbound-rtp') baseInbound = stat;
  });

  now.forEach(stat => {
    if (stat.type === 'inbound-rtp' && stat.id === baseInbound?.id) {
      currentInbound = stat;
    }
  });

  if (!currentInbound || !baseInbound) {
    return null;
  }

  const packetsReceived = currentInbound.packetsReceived - baseInbound.packetsReceived;
  const packetsLost = currentInbound.packetsLost - baseInbound.packetsLost;
  const totalPackets = packetsReceived + packetsLost;

  if (totalPackets === 0) {
    return 0;
  }

  const lossRate = packetsLost / totalPackets;

  console.log(`Interval packet loss: ${(lossRate * 100).toFixed(2)}%`);

  return lossRate;
}
```

## Bitrate Calculation

### Video Bitrate

```javascript
class BitrateCalculator {
  constructor() {
    this.baseline = null;
  }

  async calculate(pc) {
    const now = await pc.getStats();

    if (!this.baseline) {
      this.baseline = now;
      return null;
    }

    const results = {
      send: {},
      receive: {}
    };

    // Calculate for each outbound stream
    now.forEach(nowStat => {
      if (nowStat.type === 'outbound-rtp') {
        const baseStat = this.baseline.get(nowStat.id);
        if (!baseStat) return;

        const interval = (nowStat.timestamp - baseStat.timestamp) / 1000; // seconds
        const bytesSent = nowStat.bytesSent - baseStat.bytesSent;
        const bitrate = (bytesSent * 8) / interval; // bits per second

        results.send[nowStat.id] = {
          kind: nowStat.kind,
          bitrate: bitrate,
          mbps: (bitrate / 1000000).toFixed(2),
          targetBitrate: nowStat.targetBitrate
        };
      }

      if (nowStat.type === 'inbound-rtp') {
        const baseStat = this.baseline.get(nowStat.id);
        if (!baseStat) return;

        const interval = (nowStat.timestamp - baseStat.timestamp) / 1000;
        const bytesReceived = nowStat.bytesReceived - baseStat.bytesReceived;
        const bitrate = (bytesReceived * 8) / interval;

        results.receive[nowStat.id] = {
          kind: nowStat.kind,
          bitrate: bitrate,
          mbps: (bitrate / 1000000).toFixed(2)
        };
      }
    });

    // Update baseline for next calculation
    this.baseline = now;

    return results;
  }

  display(results) {
    if (!results) {
      console.log('Gathering baseline...');
      return;
    }

    console.log('Send Bitrates:');
    Object.entries(results.send).forEach(([id, data]) => {
      console.log(`  ${data.kind}: ${data.mbps} Mbps (target: ${(data.targetBitrate / 1000000).toFixed(2)} Mbps)`);
    });

    console.log('Receive Bitrates:');
    Object.entries(results.receive).forEach(([id, data]) => {
      console.log(`  ${data.kind}: ${data.mbps} Mbps`);
    });
  }
}

// Usage
const calculator = new BitrateCalculator();
setInterval(async () => {
  const results = await calculator.calculate(pc);
  calculator.display(results);
}, 1000);
```

## Quality Monitoring

### Video Quality Monitor

```javascript
class VideoQualityMonitor {
  async monitor(pc) {
    const stats = await pc.getStats();
    const quality = {
      send: {},
      receive: {}
    };

    stats.forEach(stat => {
      if (stat.type === 'outbound-rtp' && stat.kind === 'video') {
        const avgEncodeTime = stat.totalEncodeTime / stat.framesEncoded;

        quality.send = {
          resolution: `${stat.frameWidth}x${stat.frameHeight}`,
          fps: stat.framesPerSecond?.toFixed(1),
          limitation: stat.qualityLimitationReason,
          avgEncodeTime: `${(avgEncodeTime * 1000).toFixed(2)}ms`,
          keyFrames: stat.keyFramesEncoded
        };
      }

      if (stat.type === 'inbound-rtp' && stat.kind === 'video') {
        const freezeRate = stat.freezeCount / ((stat.timestamp - stat.lastPacketReceivedTimestamp) / 1000);
        const dropRate = stat.framesDropped / stat.framesReceived;

        quality.receive = {
          resolution: `${stat.frameWidth}x${stat.frameHeight}`,
          fps: stat.framesPerSecond?.toFixed(1),
          freezes: `${stat.freezeCount} (${freezeRate.toFixed(2)}/s)`,
          dropRate: `${(dropRate * 100).toFixed(2)}%`,
          jitter: `${(stat.jitter * 1000).toFixed(2)}ms`
        };
      }
    });

    console.log('Video Quality:');
    console.log('Send:', quality.send);
    console.log('Receive:', quality.receive);

    return quality;
  }

  assessQuality(quality) {
    const issues = [];

    if (quality.send.limitation && quality.send.limitation !== 'none') {
      issues.push(`Send limited by: ${quality.send.limitation}`);
    }

    if (quality.receive.dropRate && parseFloat(quality.receive.dropRate) > 5) {
      issues.push(`High frame drop rate: ${quality.receive.dropRate}`);
    }

    if (quality.receive.freezes && quality.receive.freezes.split('(')[0].trim() > 10) {
      issues.push('Frequent video freezes detected');
    }

    return issues.length > 0 ? issues : ['Quality OK'];
  }
}
```

### Audio Quality Monitor

```javascript
class AudioQualityMonitor {
  async monitor(pc) {
    const stats = await pc.getStats();
    const quality = {
      send: {},
      receive: {}
    };

    stats.forEach(stat => {
      if (stat.type === 'media-source' && stat.kind === 'audio') {
        quality.send.audioLevel = stat.audioLevel?.toFixed(3);
        quality.send.echoReturnLoss = stat.echoReturnLoss?.toFixed(1) + ' dB';
      }

      if (stat.type === 'inbound-rtp' && stat.kind === 'audio') {
        const concealmentRate = stat.concealedSamples / stat.totalSamplesReceived;

        quality.receive = {
          audioLevel: stat.audioLevel?.toFixed(3),
          jitter: `${(stat.jitter * 1000).toFixed(2)}ms`,
          packetsLost: stat.packetsLost,
          concealmentRate: `${(concealmentRate * 100).toFixed(2)}%`,
          concealmentEvents: stat.concealmentEvents
        };
      }
    });

    console.log('Audio Quality:');
    console.log('Send:', quality.send);
    console.log('Receive:', quality.receive);

    return quality;
  }
}
```

## Connection Diagnostics

### Complete Connection Health Check

```javascript
async function diagnoseConnection(pc) {
  const stats = await pc.getStats();
  const diagnosis = {
    ice: {},
    dtls: {},
    media: { send: [], receive: [] },
    dataChannels: [],
    issues: []
  };

  stats.forEach(stat => {
    switch (stat.type) {
      case 'transport':
        diagnosis.ice.state = stat.iceState;
        diagnosis.dtls.state = stat.dtlsState;

        if (stat.iceState !== 'connected' && stat.iceState !== 'completed') {
          diagnosis.issues.push(`ICE not connected: ${stat.iceState}`);
        }

        if (stat.dtlsState !== 'connected') {
          diagnosis.issues.push(`DTLS not connected: ${stat.dtlsState}`);
        }

        // Get selected candidate pair
        if (stat.selectedCandidatePairId) {
          const pair = stats.get(stat.selectedCandidatePairId);
          const local = stats.get(pair.localCandidateId);
          const remote = stats.get(pair.remoteCandidateId);

          diagnosis.ice.connection = {
            type: `${local.candidateType} -> ${remote.candidateType}`,
            protocol: local.protocol,
            rtt: (pair.currentRoundTripTime * 1000).toFixed(1) + 'ms'
          };

          if (local.candidateType === 'relay' || remote.candidateType === 'relay') {
            diagnosis.issues.push('Using TURN relay (may indicate firewall/NAT issues)');
          }
        }
        break;

      case 'outbound-rtp':
        diagnosis.media.send.push({
          kind: stat.kind,
          ssrc: stat.ssrc,
          packetsSent: stat.packetsSent,
          bytesSent: stat.bytesSent
        });
        break;

      case 'inbound-rtp':
        const lossRate = stat.packetsLost / (stat.packetsReceived + stat.packetsLost);

        diagnosis.media.receive.push({
          kind: stat.kind,
          ssrc: stat.ssrc,
          packetsReceived: stat.packetsReceived,
          packetsLost: stat.packetsLost,
          lossRate: (lossRate * 100).toFixed(2) + '%'
        });

        if (lossRate > 0.05) {
          diagnosis.issues.push(`High packet loss on ${stat.kind}: ${(lossRate * 100).toFixed(2)}%`);
        }
        break;

      case 'data-channel':
        diagnosis.dataChannels.push({
          label: stat.label,
          state: stat.state,
          messagesSent: stat.messagesSent,
          messagesReceived: stat.messagesReceived
        });

        if (stat.state !== 'open' && stat.state !== 'connecting') {
          diagnosis.issues.push(`Data channel "${stat.label}" is ${stat.state}`);
        }
        break;
    }
  });

  console.log('Connection Diagnosis:');
  console.log(JSON.stringify(diagnosis, null, 2));

  return diagnosis;
}
```

## Performance Tracking

### Stats Dashboard

```javascript
class StatsDashboard {
  constructor(pc) {
    this.pc = pc;
    this.baseline = null;
    this.history = [];
  }

  async update() {
    const stats = await this.pc.getStats();
    const snapshot = {
      timestamp: Date.now(),
      transport: {},
      streams: []
    };

    stats.forEach(stat => {
      if (stat.type === 'transport') {
        snapshot.transport = {
          iceState: stat.iceState,
          dtlsState: stat.dtlsState,
          bytesSent: stat.bytesSent,
          bytesReceived: stat.bytesReceived
        };
      }

      if (stat.type === 'candidate-pair' && stat.nominated && stat.state === 'succeeded') {
        snapshot.transport.rtt = (stat.currentRoundTripTime * 1000).toFixed(1);
        snapshot.transport.availableBandwidth = stat.availableOutgoingBitrate ?
          (stat.availableOutgoingBitrate / 1000000).toFixed(2) + ' Mbps' : 'N/A';
      }

      if (stat.type === 'outbound-rtp' || stat.type === 'inbound-rtp') {
        const base = this.baseline?.get(stat.id);

        if (base) {
          const interval = (stat.timestamp - base.timestamp) / 1000;
          const bytes = stat.type === 'outbound-rtp' ?
            stat.bytesSent - base.bytesSent :
            stat.bytesReceived - base.bytesReceived;

          snapshot.streams.push({
            type: stat.type,
            kind: stat.kind,
            bitrate: ((bytes * 8) / interval / 1000000).toFixed(2) + ' Mbps',
            packets: stat.type === 'outbound-rtp' ? stat.packetsSent : stat.packetsReceived
          });
        }
      }
    });

    this.history.push(snapshot);
    if (this.history.length > 60) {
      this.history.shift(); // Keep last 60 samples
    }

    this.baseline = stats;

    return snapshot;
  }

  render() {
    if (this.history.length === 0) return;

    const latest = this.history[this.history.length - 1];

    console.clear();
    console.log('=== WebRTC Stats Dashboard ===\n');
    console.log(`Transport: ICE ${latest.transport.iceState}, DTLS ${latest.transport.dtlsState}`);
    console.log(`RTT: ${latest.transport.rtt}ms | Available: ${latest.transport.availableBandwidth}\n`);

    console.log('Media Streams:');
    latest.streams.forEach(stream => {
      console.log(`  ${stream.type} (${stream.kind}): ${stream.bitrate}`);
    });

    console.log(`\nHistory: ${this.history.length} samples`);
  }

  async start(intervalMs = 1000) {
    // Initialize baseline
    this.baseline = await this.pc.getStats();

    this.interval = setInterval(async () => {
      await this.update();
      this.render();
    }, intervalMs);
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
    }
  }
}

// Usage
const dashboard = new StatsDashboard(pc);
await dashboard.start(1000); // Update every second
```

## Debugging Helpers

### Log All Stats

```javascript
async function logAllStats(pc) {
  const stats = await pc.getStats();

  console.log(`\n=== Stats Report (${new Date().toISOString()}) ===\n`);

  const grouped = {};
  stats.forEach(stat => {
    if (!grouped[stat.type]) {
      grouped[stat.type] = [];
    }
    grouped[stat.type].push(stat);
  });

  Object.entries(grouped).forEach(([type, items]) => {
    console.log(`\n${type} (${items.length}):`);
    items.forEach(stat => {
      console.log(`  ID: ${stat.id}`);
      Object.entries(stat).forEach(([key, value]) => {
        if (key !== 'type' && key !== 'id' && key !== 'timestamp') {
          console.log(`    ${key}: ${value}`);
        }
      });
      console.log('');
    });
  });
}
```

### Export Stats to JSON

```javascript
async function exportStats(pc, filename = 'webrtc-stats.json') {
  const stats = await pc.getStats();
  const statsArray = [];

  stats.forEach(stat => {
    statsArray.push(stat);
  });

  const json = JSON.stringify(statsArray, null, 2);

  // Browser: download as file
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);

  console.log(`Exported ${statsArray.length} stats objects to ${filename}`);
}
```

## Summary

These examples demonstrate:

1. **Basic retrieval** - Getting stats from different sources
2. **Packet loss** - Calculating interval loss rates (per spec example)
3. **Bitrate calculation** - Measuring send/receive rates
4. **Quality monitoring** - Assessing video and audio quality
5. **Connection diagnostics** - Complete health checks
6. **Performance tracking** - Real-time dashboards
7. **Debugging** - Logging and exporting stats

Use these patterns as starting points for your WebRTC monitoring and debugging needs.
