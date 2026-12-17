"""Train offline with mlxtend, numpy, scipy and scikit-learn."""
import json
from pathlib import Path
import numpy as np
from mlxtend.data import mnist_data
from sklearn.neural_network import MLPClassifier
from sklearn.model_selection import train_test_split
from scipy.ndimage import rotate, shift, maximum_filter, gaussian_filter

X, y = mnist_data()
X = (X / X.max()).astype("float32")
x, test, labels, truth = train_test_split(X, y, test_size=1000, stratify=y, random_state=27)
rng = np.random.default_rng(18)
def augment(a):
    b = rotate(a.reshape(28,28), rng.uniform(-15,15), reshape=False, order=1)
    if rng.random()<.35:
        b = maximum_filter(b, size=2)
    return gaussian_filter(shift(b, rng.uniform(-1.6,1.6,2), order=1), .38).ravel()
data = np.vstack([x]+[np.array([augment(a) for a in x]) for _ in range(3)])
model = MLPClassifier(hidden_layer_sizes=(64,32),batch_size=128,max_iter=32,random_state=9,learning_rate_init=.002)
model.fit(data,np.tile(labels,4))
acc = model.score(test,truth)
print("held-out",acc)
out = Path(__file__).resolve().parent
np.concatenate([v.ravel() for pair in zip(model.coefs_, model.intercepts_) for v in pair]).astype("<f4").tofile(out/"mnist.bin")
(out/"metrics.json").write_text(json.dumps(dict(accuracy=acc,train=4000,test=1000)))
