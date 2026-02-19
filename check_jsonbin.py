import requests
import json

api_key = "$2a$10$9sMz7j2iiIWGMezYadXaT.OQyckbQVaDTKoEtgBjC/goHMSeLbfTy"
bin_id = "6991a88cd0ea881f40bc0a5a"
url = f"https://api.jsonbin.io/v3/b/{bin_id}/latest"

headers = {
    "X-Master-Key": api_key
}

response = requests.get(url, headers=headers)

if response.status_code == 200:
    data = response.json()
    print(json.dumps(data, indent=2))
else:
    print(f"Error: {response.status_code}")
    print(response.text)
