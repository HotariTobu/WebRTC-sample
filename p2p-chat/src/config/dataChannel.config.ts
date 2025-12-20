// Data channel configuration

export interface DataChannelConfig {
  label: string;
  options: RTCDataChannelInit;
}

export const defaultDataChannelConfig: DataChannelConfig = {
  label: 'chat',
  options: {
    ordered: true, // Guarantee message order
  },
};
