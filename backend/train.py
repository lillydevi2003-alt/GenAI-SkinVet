import os
import argparse
import torch
import torch.nn as nn
import torch.optim as optim
from torchvision import datasets, transforms
from torch.utils.data import DataLoader, random_split
from app.ml_model import SkinVetCNN, CLASSES

def train_and_test_model(dataset_path: str, epochs: int = 5, batch_size: int = 16, lr: float = 0.001, split_ratio: float = 0.8):
    """
    Splits the dataset into train and test sets, trains the SkinVetCNN model on train,
    evaluates on test, and prints the performance metrics.
    """
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Executing on device: {device}")

    # Standard augmentations for training
    transform_train = transforms.Compose([
        transforms.Resize((128, 128)),
        transforms.RandomHorizontalFlip(),
        transforms.RandomRotation(15),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])

    # Basic transforms for testing
    transform_test = transforms.Compose([
        transforms.Resize((128, 128)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])

    if not os.path.exists(dataset_path):
        print(f"[ERROR] Dataset path '{dataset_path}' does not exist.")
        return

    print(f"Loading full dataset from {dataset_path}...")
    try:
        # Load full dataset first
        full_dataset = datasets.ImageFolder(root=dataset_path)
    except Exception as e:
        print(f"[ERROR] Failed to load ImageFolder dataset: {e}")
        return

    total_samples = len(full_dataset)
    train_size = int(split_ratio * total_samples)
    test_size = total_samples - train_size

    print(f"Total images found: {total_samples}")
    print(f"Split ratio: {split_ratio:.2f} | Train samples: {train_size} | Test samples: {test_size}")

    # Use random_split with generator for reproducibility
    generator = torch.Generator().manual_seed(42)
    train_dataset, test_dataset = random_split(full_dataset, [train_size, test_size], generator=generator)

    # Apply specific transforms to splits
    # Custom wrapper to apply transforms dynamically on split datasets
    class TransformedDataset(torch.utils.data.Dataset):
        def __init__(self, subset, transform=None):
            self.subset = subset
            self.transform = transform

        def __getitem__(self, index):
            x, y = self.subset[index]
            if self.transform:
                x = self.transform(x)
            return x, y

        def __len__(self):
            return len(self.subset)

    train_data = TransformedDataset(train_dataset, transform=transform_train)
    test_data = TransformedDataset(test_dataset, transform=transform_test)

    train_loader = DataLoader(train_data, batch_size=batch_size, shuffle=True, num_workers=0)
    test_loader = DataLoader(test_data, batch_size=batch_size, shuffle=False, num_workers=0)

    # Initialize model
    model = SkinVetCNN(num_classes=2).to(device)
    criterion = nn.CrossEntropyLoss()
    optimizer = optim.Adam(model.parameters(), lr=lr)

    print(f"Training for {epochs} epochs...")

    for epoch in range(epochs):
        # --- TRAINING PHASE ---
        model.train()
        running_train_loss = 0.0
        train_correct = 0
        train_total = 0
        
        for inputs, labels in train_loader:
            inputs, labels = inputs.to(device), labels.to(device)
            
            optimizer.zero_grad()
            outputs = model(inputs)
            loss = criterion(outputs, labels)
            loss.backward()
            optimizer.step()
            
            running_train_loss += loss.item() * inputs.size(0)
            _, train_predicted = outputs.max(1)
            train_total += labels.size(0)
            train_correct += train_predicted.eq(labels).sum().item()
            
        epoch_train_loss = running_train_loss / train_total
        epoch_train_acc = (train_correct / train_total) * 100.0

        # --- TESTING PHASE ---
        model.eval()
        running_test_loss = 0.0
        test_correct = 0
        test_total = 0
        
        with torch.no_grad():
            for inputs, labels in test_loader:
                inputs, labels = inputs.to(device), labels.to(device)
                outputs = model(inputs)
                loss = criterion(outputs, labels)
                
                running_test_loss += loss.item() * inputs.size(0)
                _, test_predicted = outputs.max(1)
                test_total += labels.size(0)
                test_correct += test_predicted.eq(labels).sum().item()

        epoch_test_loss = running_test_loss / test_total
        epoch_test_acc = (test_correct / test_total) * 100.0

        print(f"Epoch [{epoch+1}/{epochs}]")
        print(f"  Train -> Loss: {epoch_train_loss:.4f} | Accuracy: {epoch_train_acc:.2f}%")
        print(f"  Test  -> Loss: {epoch_test_loss:.4f} | Accuracy: {epoch_test_acc:.2f}%")

    # Save trained weights
    weights_dir = os.path.join(os.path.dirname(__file__), "app")
    weights_path = os.path.join(weights_dir, "skinvet_weights.pth")
    os.makedirs(weights_dir, exist_ok=True)
    
    torch.save(model.state_dict(), weights_path)
    print(f"\n[SUCCESS] Model weights saved to: {weights_path}")
    
    # Final Test Performance Breakdown
    model.eval()
    all_preds = []
    all_labels = []
    with torch.no_grad():
        for inputs, labels in test_loader:
            inputs = inputs.to(device)
            outputs = model(inputs)
            _, predicted = outputs.max(1)
            all_preds.extend(predicted.cpu().numpy())
            all_labels.extend(labels.numpy())

    # Calculate Confusion Matrix values manually for 2 classes
    tp = sum(1 for p, l in zip(all_preds, all_labels) if p == 1 and l == 1) # Lumpy correct
    tn = sum(1 for p, l in zip(all_preds, all_labels) if p == 0 and l == 0) # Healthy correct
    fp = sum(1 for p, l in zip(all_preds, all_labels) if p == 1 and l == 0) # Healthy classified as Lumpy
    fn = sum(1 for p, l in zip(all_preds, all_labels) if p == 0 and l == 1) # Lumpy classified as Healthy

    print("\n================ FINAL EVALUATION BREAKDOWN ================")
    print(f"Accuracy: {epoch_test_acc:.2f}%")
    print(f"Confusion Matrix:")
    print(f"               Predicted Healthy  Predicted Lumpy")
    print(f"Actual Healthy       TN: {tn:3d}            FP: {fp:3d}")
    print(f"Actual Lumpy         FN: {fn:3d}            TP: {tp:3d}")
    print("------------------------------------------------------------")
    
    precision = (tp / (tp + fp)) * 100.0 if (tp + fp) > 0 else 0
    recall = (tp / (tp + fn)) * 100.0 if (tp + fn) > 0 else 0
    f1 = (2 * precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
    
    print(f"Lumpy Skin Disease Precision : {precision:.2f}%")
    print(f"Lumpy Skin Disease Recall    : {recall:.2f}%")
    print(f"Lumpy Skin Disease F1-Score  : {f1:.2f}%")
    print("============================================================\n")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train and Test SkinVetCNN on custom cow skin disease datasets.")
    parser.add_argument("--dataset", type=str, default="cdatasets", help="Path to dataset directory.")
    parser.add_argument("--epochs", type=int, default=5, help="Number of epochs.")
    parser.add_argument("--batch_size", type=int, default=16, help="Batch size.")
    parser.add_argument("--lr", type=float, default=0.001, help="Learning rate.")
    parser.add_argument("--split", type=float, default=0.8, help="Train/Test split ratio.")
    
    args = parser.parse_args()
    train_and_test_model(
        dataset_path=args.dataset,
        epochs=args.epochs,
        batch_size=args.batch_size,
        lr=args.lr,
        split_ratio=args.split
    )
