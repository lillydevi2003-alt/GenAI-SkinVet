import os
import zipfile
from pathlib import Path

def zip_project(output_filename: str = "genai-skinvet-framework.zip"):
    """
    Creates a zip archive of the workspace project files, excluding temporary dependency
    directories (like node_modules, venv, pycache) and runtime databases.
    """
    project_dir = Path(__file__).resolve().parent
    exclude_folders = {
        "node_modules",
        "venv",
        "__pycache__",
        ".git",
        ".vite",
        "data"  # Exclude runtime databases/uploads for a clean codebase package
    }
    
    exclude_files = {
        output_filename,
        "create_zip.py",
        "skinvet.db"
    }

    print(f"Archiving clean codebase to {output_filename}...")
    zip_path = project_dir / output_filename
    
    file_count = 0
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for root, dirs, files in os.walk(project_dir):
            # Convert root to a Path object relative to project_dir
            rel_path = Path(root).relative_to(project_dir)
            
            # Check if current folder or any parent is in exclude_folders
            should_exclude_folder = False
            for part in rel_path.parts:
                if part in exclude_folders:
                    should_exclude_folder = True
                    break
                    
            if should_exclude_folder:
                continue

            # Add folders explicitly if empty
            if not dirs and not files:
                zipf.write(root, rel_path)
                file_count += 1
                
            for file in files:
                if file in exclude_files or file.endswith('.zip') or file.endswith('.pyc'):
                    continue
                file_path = Path(root) / file
                rel_file_path = rel_path / file
                zipf.write(file_path, rel_file_path)
                file_count += 1

    # Re-create empty uploads folder in zip structure
    # This ensures that when the user unzips, the empty folder is there
    # Wait, they don't strictly need it as config.py creates it dynamically, but it's nice.
    
    print(f"Archived {file_count} files successfully.")
    print(f"ZIP package size: {os.path.getsize(zip_path) / 1024:.2f} KB")
    print(f"Location: {zip_path}")

if __name__ == "__main__":
    zip_project()
