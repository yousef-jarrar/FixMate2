<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminCategoryManagementTest extends TestCase
{
    use DatabaseTransactions;

    public function test_list_preserves_search_count_and_pagination_contract(): void
    {
        $first = $this->category('سباكة');
        $this->category('كهرباء');
        $this->category('قسم مؤرشف', true);
        foreach ([[false, true], [false, false], [true, true]] as [$deleted, $active]) {
            DB::table('services')->insert(['category_id' => $first->id, 'name' => 'Fixture service', 'description' => 'Fixture',
                'image' => 'fixture.jpg', 'approval_status' => 'approved', 'is_deleted' => $deleted, 'is_active' => $active]);
        }
        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh(), 'web');
        $this->get(route('admin.categories'))->assertOk()->assertSee('سباكة')->assertSee('كهرباء')->assertDontSee('قسم مؤرشف');
        $list = $this->getJson(route('api.admin.categories.index', ['q' => 'سباك']))->assertOk()
            ->assertJsonPath('total', 1)->assertJsonPath('per_page', 10)->assertJsonPath('data.0.services_count', 1)
            ->assertJsonMissingPath('data.0.active_name')->assertJsonStructure(['html', 'links', 'current_page', 'last_page']);
        $this->assertStringNotContainsString('<!doctype', $list->json('html'));
    }

    public function test_web_writes_and_replaces_image_and_api_archives_without_removing_services(): void
    {
        config(['cloudinary.image_driver' => 'local']);
        Storage::fake('public');
        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh(), 'web');
        $this->get(route('admin.categories.create'))->assertOk()->assertSee('multipart/form-data', false);
        $this->post(route('admin.categories.store'), ['name' => 'تكييف', 'description' => 'صيانة', 'image' => $this->image()])
            ->assertRedirect(route('admin.categories'))->assertSessionHas('success');
        $category = Category::where('name', 'تكييف')->sole();
        $previous = $category->image;
        Storage::disk('public')->assertExists($previous);
        $this->get(route('category.image.show', $category))->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->get(route('admin.categories.edit', $category))->assertOk()->assertSee('تكييف');

        $this->put(route('admin.categories.update', $category), ['name' => 'تكييف وتبريد', 'description' => 'وصف جديد', 'image' => $this->image()])
            ->assertRedirect(route('admin.categories'));
        $category->refresh();
        $this->assertSame('تكييف وتبريد', $category->name);
        Storage::disk('public')->assertExists($category->image);
        Storage::disk('public')->assertMissing($previous);

        $service = DB::table('services')->insertGetId(['category_id' => $category->id, 'name' => 'Fixture', 'description' => 'Fixture', 'image' => 'fixture.jpg', 'approval_status' => 'approved']);
        $this->deleteJson(route('api.admin.categories.destroy', $category))->assertNoContent();
        $this->assertTrue($category->refresh()->is_deleted);
        $this->assertDatabaseHas('services', ['id' => $service, 'category_id' => $category->id]);
        Storage::disk('public')->assertExists($category->image);
        $this->get(route('admin.categories.edit', $category))->assertNotFound();
        $this->get(route('category.image.show', $category))->assertNotFound();
        $this->post(route('api.admin.categories.store'), ['name' => $category->name, 'description' => 'Reuse', 'image' => $this->image()], ['Accept' => 'application/json'])
            ->assertCreated()->assertJsonPath('data.name', $category->name);
    }

    public function test_active_name_constraint_and_upload_validation(): void
    {
        $this->category('نجارة');
        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh(), 'web');
        $this->post(route('admin.categories.store'), ['name' => 'نجارة', 'description' => '', 'image' => UploadedFile::fake()->create('invalid.pdf', 100, 'application/pdf')])
            ->assertSessionHasErrors(['name', 'description', 'image']);
        $this->expectException(UniqueConstraintViolationException::class);
        $this->category('نجارة');
    }

    public function test_non_admins_cannot_change_categories(): void
    {
        $category = $this->category('Protected category');
        $this->get(route('admin.categories'))->assertRedirect(route('login'));
        $this->getJson(route('api.admin.categories.index'))->assertUnauthorized();
        $this->actingAs(User::factory()->create()->refresh(), 'web');
        $this->get(route('admin.categories'))->assertForbidden();
        $this->post(route('admin.categories.store'))->assertForbidden();
        $this->deleteJson(route('api.admin.categories.destroy', $category))->assertForbidden();
        $this->assertFalse($category->refresh()->is_deleted);
    }

    private function category(string $name, bool $archived = false): Category
    {
        return Category::forceCreate(['name' => $name, 'description' => 'Fixture', 'image' => 'fixture.jpg', 'is_deleted' => $archived]);
    }

    private function image(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('fixture.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='));
    }
}
