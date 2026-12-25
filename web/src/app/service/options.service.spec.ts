import { API, describeApiCalls } from '../../testing/api';
import { OptionsService } from './options.service';

const size = { name: 'Size', values: ['S', 'M'] };

describe('OptionsService', () => {
  describeApiCalls(OptionsService, [
    { name: "lists a product's options", call: (s) => s.getOptions('p1'), method: 'GET', url: `${API}/products/p1/options`, reply: [size] },
    { name: 'adds an option', call: (s) => s.createOption('p1', size), method: 'POST', url: `${API}/products/p1/options`, body: size, reply: size },
    { name: "replaces a product's options", call: (s) => s.updateOptions('p1', [size]), method: 'PUT', url: `${API}/products/p1/options`, body: [size], reply: [size] },
  ]);
});
