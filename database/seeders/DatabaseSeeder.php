<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();


        $employees = [
            ['full' => 'Abrot, Wristly Junsan',          'first' => 'Wristly Junsan', 'last' => 'Abrot'],
            ['full' => 'Alingasa, Ray Francis Bacarisas', 'first' => 'Ray Francis',   'last' => 'Alingasa'],
            ['full' => 'Arreo, Barry Quinal',            'first' => 'Barry',          'last' => 'Arreo'],
            ['full' => 'Becera, Carlo Boneto Cabatuan',  'first' => 'Carlo Boneto',   'last' => 'Becera'],
            ['full' => 'Borday, Jenn Eric Gutang',       'first' => 'Jenn Eric',      'last' => 'Borday'],
            ['full' => 'Briol, Ronald Anthony Paez',     'first' => 'Ronald Anthony', 'last' => 'Briol'],
            ['full' => 'Calang, Marc Gil Pagapulaan',    'first' => 'Marc Gil',       'last' => 'Calang'],
            ['full' => 'Carpizo, Rosalie Lucas',         'first' => 'Rosalie',        'last' => 'Carpizo'],
            ['full' => 'Catedral, Lorene Sia',           'first' => 'Lorene',         'last' => 'Catedral'],
            ['full' => 'Clarete, Carlito Jr. Pacudan',   'first' => 'Carlito Jr.',    'last' => 'Clarete'],
            ['full' => 'Durango, Kim Cordora',           'first' => 'Kim',            'last' => 'Durango'],
            ['full' => 'Joloyohoy, Aizy Lyn Paglinawan', 'first' => 'Aizy Lyn',       'last' => 'Joloyohoy'],
            ['full' => 'Joloyohoy, Ryan Eballe',         'first' => 'Ryan',           'last' => 'Joloyohoy'],
            ['full' => 'Lim, Diana Ayento',              'first' => 'Diana',          'last' => 'Lim'],
            ['full' => 'Madayag, Dave Candar',           'first' => 'Dave',           'last' => 'Madayag'],
            ['full' => 'Malinao, Fren Elias De Veyra',   'first' => 'Fren Elias',     'last' => 'Malinao'],
            ['full' => 'Maniago, Georiss Mae Pacot',     'first' => 'Georiss Mae',    'last' => 'Maniago'],
            ['full' => 'Overly, Michael Utlang',         'first' => 'Michael',        'last' => 'Overly'],
            ['full' => 'Pagios, Michael Rivas',          'first' => 'Michael',        'last' => 'Pagios'],
            ['full' => 'Paquibol, Eddel Jane Etulle',    'first' => 'Eddel Jane',     'last' => 'Paquibol'],
            ['full' => 'Posas, Amado Mazo',              'first' => 'Amado',          'last' => 'Posas'],
            ['full' => 'Rapirap, Icy Rose Ann Lloren',   'first' => 'Icy Rose Ann',   'last' => 'Rapirap'],
            ['full' => 'Sanchez-Elmedulan, April Rose Anne Ysulan', 'first' => 'April Rose Anne', 'last' => 'Sanchez-Elmedulan'],
            ['full' => 'Tadle, Marie Lynn Boyles',       'first' => 'Marie Lynn',     'last' => 'Tadle'],
            ['full' => 'Uayan, John Lenn Alacida',       'first' => 'John Lenn',      'last' => 'Uayan'],
            ['full' => 'Villanueva, Grace De Los Reyes', 'first' => 'Grace',          'last' => 'Villanueva'],
            ['full' => 'Yu, Angelic Mae Macuno',         'first' => 'Angelic Mae',    'last' => 'Yu'],

            // Second group
            ['full' => 'Ablan, France Juliet Ondap',     'first' => 'France Juliet',  'last' => 'Ablan'],
            ['full' => 'Alsong, Gerrymike Verano',       'first' => 'Gerrymike',      'last' => 'Alsong'],
            ['full' => 'Castro, John Mike Suarez',       'first' => 'John Mike',      'last' => 'Castro'],
            ['full' => 'Miranda, Jesson Arcenas',        'first' => 'Jesson',         'last' => 'Miranda'],
            ['full' => 'Piedra, Dexter Lacombis',        'first' => 'Dexter',         'last' => 'Piedra'],
            ['full' => 'Ticano, James Mag-abo',          'first' => 'James',          'last' => 'Ticano'],
            ['full' => 'Vagallon, Rocky Taño',           'first' => 'Rocky',          'last' => 'Vagallon'],
        ];

        foreach ($employees as $emp) {
            User::create([
                'name'          => $emp['full'],
                'first_name'    => $emp['first'],
                'last_name'     => $emp['last'],
                'middle_name'   => null,
                'suffix'        => null,
                'email'         => strtolower(str_replace(' ', '', $emp['first'])) . '.' . strtolower($emp['last']) . '@company.com', // optional  // Default password
                'role'          => 'employee',
                'password' => 'password',
                'position'      => null,
                'unit'          => null,
                'profile_photo' => null,                        // We'll remove just_profile.jpg later
                'created_at'    => now(),
                'updated_at'    => now(),
            ]);
        }
    }
}
