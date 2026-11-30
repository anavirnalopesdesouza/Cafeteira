from pathlib import Path
from urllib.request import Request, urlopen
from concurrent.futures import ThreadPoolExecutor
import json

photos = {
    'espresso-tonic': 'https://upload.wikimedia.org/wikipedia/commons/2/21/Espresso_and_tonic_20140519.jpg',
    'pao-queijo': 'https://upload.wikimedia.org/wikipedia/commons/a/aa/Pao_de_queijo_brasil.jpg',
    'bolo-cenoura': 'https://upload.wikimedia.org/wikipedia/commons/c/ca/Peda%C3%A7o_de_Bolo_de_Cenoura%2C_08-12-2020.jpg',
    'chocolate': 'https://images.pexels.com/photos/13530490/pexels-photo-13530490.jpeg?auto=compress&cs=tinysrgb&w=1000',
    'caneca-personalizada': 'https://images.pexels.com/photos/6312237/pexels-photo-6312237.jpeg?auto=compress&cs=tinysrgb&w=1000',
    'pocao-dourada': 'https://images.pexels.com/photos/7091587/pexels-photo-7091587.jpeg?auto=compress&cs=tinysrgb&w=1000',
    'bolo-neon': 'https://images.pexels.com/photos/6999349/pexels-photo-6999349.jpeg?auto=compress&cs=tinysrgb&w=1000',
    'review-coado': 'https://images.unsplash.com/photo-1494314671902-399b18174975?auto=format&fit=crop&w=900&q=82',
    'review-cappuccino': 'https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=900&q=82',
    'review-latte': 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=82',
    'review-croissant': 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=900&q=82',
}
target = Path('artifacts/product-photos')
target.mkdir(parents=True, exist_ok=True)

def download(item):
    name, url = item
    request = Request(url, headers={'User-Agent': 'AromaTempoDemo/1.0 (product photography review)'})
    try:
        with urlopen(request, timeout=30) as response:
            if not response.headers.get('Content-Type', '').startswith('image/'):
                raise ValueError('Not an image')
            (target / f'{name}.jpg').write_bytes(response.read())
        return {'name': name, 'ok': True}
    except Exception as error:
        return {'name': name, 'error': str(error)}

with ThreadPoolExecutor(max_workers=4) as executor:
    results = list(executor.map(download, photos.items()))
print(json.dumps(results))
if any('error' in result for result in results):
    raise SystemExit(1)
